export async function downloadQuotePdf(root: HTMLElement, filename: string) {
  await document.fonts.ready;
  const pages = Array.from(root.querySelectorAll<HTMLElement>("[data-quote-page]"));
  if (!pages.length) throw new Error("Your estimate is not ready yet. Please try again.");
  const [{ jsPDF }, { toJpeg, getFontEmbedCSS }] = await Promise.all([import("jspdf"), import("html-to-image")]);
  const images = Array.from(root.querySelectorAll("img"));
  await Promise.all(images.map(image => image.decode().catch(() => undefined)));
  const fontEmbedCSS = await getFontEmbedCSS(pages[0]).catch(() => "");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: "Gardenia Event Decor — Rental Estimate", subject: "Itemized, unconfirmed event rental planning estimate", author: "Gardenia Event Decor", creator: "Gardenia Rental Studio" });
  for (let index = 0; index < pages.length; index++) {
    const page = pages[index];
    const image = await toJpeg(page, { pixelRatio: 2, quality: 0.96, fontEmbedCSS, backgroundColor: getComputedStyle(page).backgroundColor });
    if (index > 0) pdf.addPage();
    const ratio = Math.min(210 / page.offsetWidth, 297 / page.offsetHeight);
    const width = page.offsetWidth * ratio;
    const height = page.offsetHeight * ratio;
    pdf.addImage(image, "JPEG", (210 - width) / 2, 0, width, height, undefined, "FAST");
  }
  pdf.save(filename);
}
