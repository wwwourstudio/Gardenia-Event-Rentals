import { useEffect, useState } from "react";
import { gardeniaBrand } from "../lib/gardenia-brand";

const transparentLogos: Partial<Record<"white" | "original", Promise<string>>> = {};
function createTransparentLogoPng(white: boolean): Promise<string> {
  const variant = white ? "white" : "original";
  transparentLogos[variant] ??= new Promise<string>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Image conversion is unavailable in this browser.");
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < pixels.data.length; i += 4) {
          const ink = 1 - (pixels.data[i] * .2126 + pixels.data[i + 1] * .7152 + pixels.data[i + 2] * .0722) / 255;
          pixels.data[i + 3] = Math.round(pixels.data[i + 3] * ink);
          pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = white ? 255 : 0;
        }
        context.putImageData(pixels, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      } catch { reject(new Error("The original logo could not be converted. Cross-origin image access may be blocked.")); }
    };
    image.onerror = () => reject(new Error("The original logo could not be loaded. Please try again."));
    image.src = gardeniaBrand.logo;
  }).catch(error => { delete transparentLogos[variant]; throw error; });
  return transparentLogos[variant]!;
}

export function createWhiteLogoPng(): Promise<string> {
  return createTransparentLogoPng(true);
}

export function BrandLogo({ className = "", white = false, transparent = false }: { className?: string; white?: boolean; transparent?: boolean }) {
  const [png, setPng] = useState("");
  useEffect(() => {
    setPng("");
    if (!white && !transparent) return;
    let active = true;
    void createTransparentLogoPng(white).then(src => { if (active) setPng(src); }).catch(() => { /* Blended original artwork remains available if conversion is blocked. */ });
    return () => { active = false; };
  }, [white, transparent]);
  return <img src={(white || transparent) && png ? png : gardeniaBrand.logo} alt="Gardenia Event Decor" width={259} height={143} className={className} style={!png && white ? { filter: "invert(1)", mixBlendMode: "screen" } : !png && transparent ? { mixBlendMode: "multiply" } : undefined} />;
}
