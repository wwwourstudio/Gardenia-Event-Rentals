import type { jsPDF as PdfDocument } from "jspdf";

// Snapshot only the estimate document's rendered text, not the rest of the
// page or any private storage. The browser already computed every addend,
// minimum, disclaimer and owner-authored term in PricingBreakdown.
export function visibleQuoteText(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/\t+/g, " | ").replace(/\u00a0/g, " ").trim();
}

export function isLocalQuoteImage(src: string, base: string): boolean {
  if (!src) return false;
  try {
    const url = new URL(src, base);
    return url.protocol === "data:" || url.protocol === "blob:" || url.origin === new URL(base).origin;
  } catch {
    return false;
  }
}

function setEstimateProperties(pdf: PdfDocument) {
  pdf.setProperties({ title: "Gardenia Event Decor - Rental Estimate", subject: "Itemized, unconfirmed event rental planning estimate", author: "Gardenia Event Decor", creator: "Gardenia Rental Studio" });
}

export function writePlainQuotePdf(pdf: PdfDocument, pages: readonly string[]) {
  setEstimateProperties(pdf);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  const left = 15, right = 180, step = 4.8, bottom = 280;
  let y = 15;
  const heading = () => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13);
    pdf.text("Gardenia Event Decor - Local estimate copy", left, y);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text("Simplified text formatting; original quote values and terms below.", left, y + 6);
    pdf.setFontSize(10);
    y += 15;
  };
  const newPage = () => { pdf.addPage(); y = 15; heading(); };
  heading();
  for (const [index, page] of pages.entries()) {
    if (index > 0) newPage();
    for (const line of visibleQuoteText(page).split("\n")) {
      if (!line.trim()) {
        if (y + step > bottom) newPage();
        else y += step / 2;
        continue;
      }
      const wrapped: string[] = pdf.splitTextToSize(line, right);
      for (const part of wrapped) {
        if (y + step > bottom) newPage();
        pdf.text(part, left, y);
        y += step;
      }
    }
  }
}

function within<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    work,
    new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Styled estimate export exceeded its local time budget.")), ms); })
  ]).finally(() => clearTimeout(timer!));
}

export async function downloadQuotePdf(root: HTMLElement, filename: string): Promise<{ format: "styled" | "text"; remoteImagesOmitted: boolean }> {
  const pages = Array.from(root.querySelectorAll<HTMLElement>("[data-quote-page]"));
  if (!pages.length) throw new Error("Your estimate is not ready yet. Please try again.");
  const captured = pages.map(page => visibleQuoteText(page.innerText));
  if (captured.some(text => !text)) throw new Error("The estimate text is not ready yet. Please try again.");
  const remoteImagesOmitted = Array.from(root.querySelectorAll("img")).some(image => !isLocalQuoteImage(image.currentSrc || image.getAttribute("src") || "", document.baseURI));
  const { jsPDF } = await import("jspdf");
  const newPdf = () => new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });

  try {
    // Do not wait on document.fonts.ready or inspect cross-origin CSS rules.
    // The visual export uses the fonts already available to the browser, with
    // its ordinary fallback fonts. Remote photos are not re-fetched; local
    // images (including the user's local image data) still render as authored.
    const makeStyled = async () => {
      const { toJpeg } = await import("html-to-image");
      const base = document.baseURI;
      const localImage = (image: HTMLImageElement) => isLocalQuoteImage(image.currentSrc || image.getAttribute("src") || "", base);
      const images = Array.from(root.querySelectorAll("img")).filter(localImage);
      await Promise.all(images.map(image => image.decode().catch(() => undefined)));
      const pdf = newPdf();
      setEstimateProperties(pdf);
      for (const [index, page] of pages.entries()) {
        if (visibleQuoteText(page.innerText) !== captured[index] || !page.offsetWidth || !page.offsetHeight) throw new Error("The estimate changed during visual export.");
        const image = await toJpeg(page, {
          pixelRatio: 2, quality: 0.96,
          skipFonts: true, fontEmbedCSS: "",
          filter: node => !(node instanceof HTMLImageElement) || localImage(node),
          backgroundColor: getComputedStyle(page).backgroundColor,
        });
        if (visibleQuoteText(page.innerText) !== captured[index]) throw new Error("The estimate changed during visual export.");
        if (index > 0) pdf.addPage();
        const ratio = Math.min(210 / page.offsetWidth, 297 / page.offsetHeight);
        const width = page.offsetWidth * ratio;
        const height = page.offsetHeight * ratio;
        pdf.addImage(image, "JPEG", (210 - width) / 2, 0, width, height, undefined, "FAST");
      }
      return pdf;
    };
    const pdf = await within(makeStyled(), Math.min(12000, 6000 + (pages.length - 1) * 2000));
    pdf.save(filename);
    return { format: "styled", remoteImagesOmitted };
  } catch {
    // Capture is immutable even if a late raster promise completes or the
    // customer edits controls. Only this chosen PDF is saved; no double export.
    const pdf = newPdf();
    writePlainQuotePdf(pdf, captured);
    pdf.save(filename);
    return { format: "text", remoteImagesOmitted };
  }
}
