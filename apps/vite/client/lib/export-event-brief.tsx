import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { gardeniaBrand } from "./gardenia-brand";
import { BriefPdfDocument, buildBriefPdfBlocks, type BriefPdfBlock, type BriefPdfData } from "../components/planning/BriefPdfDocument";

async function embeddedLogo(): Promise<string | undefined> {
  // A missing remote logo must never prevent someone from keeping their plan.
  try {
    const response = await fetch(gardeniaBrand.logo, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return undefined;
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    return dataUrl;
  } catch { return undefined; }
}

export async function downloadEventBriefPdf(data: BriefPdfData, filename: string) {
  const [{ jsPDF }, { toPng, getFontEmbedCSS }, logo] = await Promise.all([import("jspdf"), import("html-to-image"), embeddedLogo()]);
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  // Fixed print geometry is independent of mobile viewport or the open lightbox.
  Object.assign(host.style, { position: "fixed", left: "-10000px", top: "0", width: "794px", pointerEvents: "none" });
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    const blocks = buildBriefPdfBlocks(data);
    flushSync(() => root.render(<BriefPdfDocument pages={[blocks]} prepared={data.prepared} logo={logo} />));
    await document.fonts.ready;
    await Promise.all(Array.from(host.querySelectorAll("img")).map(image => image.decode().catch(() => undefined)));
    const content = host.querySelector<HTMLElement>("[data-brief-content]")!;
    const computed = getComputedStyle(content);
    const capacity = content.clientHeight - parseFloat(computed.paddingTop) - parseFloat(computed.paddingBottom) - 4;
    const heights = Array.from(content.children).map(block => block.getBoundingClientRect().height);
    const pages: BriefPdfBlock[][] = [];
    let page: BriefPdfBlock[] = [];
    let used = 0;
    blocks.forEach((block, index) => {
      const height = heights[index];
      if (height > capacity) throw new Error("A brief section could not fit on the page.");
      let required = height;
      // Avoid stranding a section heading at the bottom of a page.
      for (let next = index; blocks[next]?.keepWithNext && next + 1 < blocks.length; next++) required += heights[next + 1];
      if (page.length && used + required > capacity) { pages.push(page); page = []; used = 0; }
      page.push(block);
      used += height;
    });
    if (page.length) pages.push(page);
    flushSync(() => root.render(<BriefPdfDocument pages={pages} prepared={data.prepared} logo={logo} />));
    await Promise.all(Array.from(host.querySelectorAll("img")).map(image => image.decode().catch(() => undefined)));
    const rendered = Array.from(host.querySelectorAll<HTMLElement>("[data-brief-page]"));
    const fontEmbedCSS = await getFontEmbedCSS(rendered[0], { preferredFontFormat: "woff2" });
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
    pdf.setProperties({ title: "Your Gardenia Event Brief", subject: "Personal event planning draft — not a quote or reservation", author: "Gardenia Event Decor", creator: "Gardenia Compass" });
    for (let index = 0; index < rendered.length; index++) {
      if (index) pdf.addPage();
      const image = await toPng(rendered[index], { pixelRatio: 2, fontEmbedCSS, cacheBust: false, width: 794, height: 1123 });
      pdf.addImage(image, "PNG", 0, 0, 210, 297, undefined, "FAST");
      // Keep contact actions usable in the exported document, not just on-screen.
      const pageBox = rendered[index].getBoundingClientRect();
      rendered[index].querySelectorAll<HTMLAnchorElement>("a[href]").forEach(anchor => {
        const box = anchor.getBoundingClientRect();
        pdf.link((box.left - pageBox.left) * 210 / 794, (box.top - pageBox.top) * 297 / 1123, box.width * 210 / 794, box.height * 297 / 1123, { url: anchor.href });
      });
    }
    await pdf.save(filename.replace(/\.(txt|pdf)$/i, "") + ".pdf", { returnPromise: true });
  } finally {
    root.unmount();
    host.remove();
  }
}
