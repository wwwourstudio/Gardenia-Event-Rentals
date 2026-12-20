import type { BoardPhoto } from "./inquiry-board";

export async function createInquiryBoardPdf(title: string, photos: BoardPhoto[], reference: string, link = "") {
  const { jsPDF } = await import("jspdf");
  await document.fonts.ready;
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: title || "Gardenia inspiration board", subject: reference, creator: "Gardenia" });
  const tokens = getComputedStyle(document.documentElement);
  // Rasterize document text with the actual loaded brand fonts, preserving Unicode.
  const canvas = document.createElement("canvas"); canvas.width = 1240; canvas.height = 1754;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Board export is unavailable in this browser.");
  const text = (value: string, x: number, y: number, width: number, size: number, family: string) => {
    const sourceFamily = family === "--font-heading" ? "--ds-font-cormorant-garamond" : family === "--font-body" ? "--ds-font-montserrat" : "--ds-font-lato";
    const weight = family === "--font-heading" ? 500 : family === "--font-label" ? 700 : 400;
    context.font = `${weight} ${size}px ${tokens.getPropertyValue(sourceFamily).trim()}`;
    context.fillStyle = tokens.getPropertyValue("--foreground").trim();
    let line = "";
    for (const paragraph of value.split("\n")) {
      for (const word of paragraph.split(/\s+/)) {
        // Split very long filenames/URLs as well as ordinary prose.
        for (const char of `${word} `) {
          if (context.measureText(line + char).width > width) { context.fillText(line, x, y); line = ""; y += size * 1.6; }
          line += char;
        }
      }
      context.fillText(line, x, y); line = ""; y += size * 1.6;
    }
    return y;
  };
  for (let index = 0; index < photos.length; index++) {
    const photo = photos[index];
    if (index) pdf.addPage();
    context.fillStyle = tokens.getPropertyValue("--background").trim(); context.fillRect(0, 0, canvas.width, canvas.height);
    text("GARDENIA / YOUR INSPIRATION", 80, 85, 1080, 24, "--font-label");
    text(title || "My celebration inspiration", 80, 165, 1080, 48, "--font-heading");
    text(`${reference} · Reference ${index + 1} of ${photos.length}`, 80, 350, 1080, 23, "--font-caption");
    const image = new Image(); image.src = photo.dataUrl; await image.decode();
    const scale = Math.min(1080 / image.naturalWidth, 660 / image.naturalHeight);
    const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
    context.drawImage(image, (1240 - width) / 2, 400 + (660 - height) / 2, width, height);
    photo.palette.colors.forEach((color, colorIndex) => { context.fillStyle = color; context.fillRect(80 + colorIndex * 78, 1095, 68, 34); });
    text("WHAT I LOVE ABOUT THIS REFERENCE", 80, 1190, 1080, 24, "--font-label");
    text(photo.note.trim() || "I’d love the studio’s guidance interpreting this reference.", 80, 1240, 1080, 26, "--font-body");
    text("Ideas for discussion, not confirmed inventory or an exact recreation. Colours are sampled locally; JEPA prototype guidance does not recognise images.", 80, 1540, 1080, 21, "--font-body");
    if (link) text("Open the shared inspiration link →", 80, 1670, 1080, 23, "--font-label");
    pdf.addImage(canvas.toDataURL("image/jpeg", .86), "JPEG", 0, 0, 210, 297);
    if (link) pdf.link(13, 278, 180, 12, { url: link });
  }
  return pdf.output("blob");
}

export function downloadBoardBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
