import sourceCsv from "./attachments/INVENTORY_-_Sheet1-35e7dc2d.csv?raw";
import { parseProductCsv } from "../lib/rental-import";
import type { Product } from "../lib/rental-store";

export const inventoryImportId = "inventory-sheet-35e7dc2d-v1";
export const inventoryImportKey = "gardenia-import-inventory-sheet-35e7dc2d-v1";
export const inventorySourceName = "INVENTORY_-_Sheet1.csv";
export const inventorySheet = parseProductCsv(sourceCsv);

type EditorialRecord = { name: string; category: string; description: string; dimensions: string; unitLabel?: string; review?: string[]; archived?: boolean };
// Editorial preparation from the attached sheet, not model inference. Missing
// facts stay missing; styling suggestions never become specifications.
const editorial: EditorialRecord[] = [
  { name: "Candelabras · style to confirm", category: "Candlelight", description: "Candelabras for your event setting. This inventory entry lists eight pieces but does not identify their finish, height or design. Ask the studio to confirm the exact style, candle requirements and rental rate before choosing this entry.", dimensions: "Style, dimensions and inclusions to confirm", review: ["No description or price supplied; do not merge with the other candelabra styles."] },
  { name: "Gold Floor-Standing Candelabra", category: "Candlelight", description: "Bring a tall, golden accent to your celebration with a floor-standing candelabra and glass cylinders. At 60 inches tall, this piece offers height beside a ceremony setting or reception display. The box and candles are rented separately.", dimensions: "60 in. tall · Gold · Glass cylinders" },
  { name: "Gold Infinity Chair", category: "Seating", description: "A gold metal Infinity chair with an off-white cushion, pairing a metallic frame with a softer seat. Repeat the design around your reception tables for a coordinated setting.", dimensions: "Gold metal · Off-white cushion · Measurements to confirm" },
  { name: "Gold Infinity Table", category: "Tables", description: "A gold Infinity table for a statement event setting. Pair with a considered seating arrangement and your chosen floral direction. Exact measurements, materials and included components should be confirmed with the studio.", dimensions: "Gold · Measurements and materials to confirm" },
  { name: "Mixed Greenery Ceremony Arch", category: "Arches & backdrops", description: "A metal-base arch with curly willow branches covered in mixed faux greenery. Its 10-foot height and 6-foot width create a botanical frame for your ceremony or event focal point. Floral customization is available; discuss your design and pricing with the studio.", dimensions: "10 ft. tall × 6 ft. wide · Metal base · Faux greenery" },
  { name: "Black Vinyl-Covered Wall", category: "Decorative walls", description: "A wooden wall with a black vinyl front cover, offering a dark backdrop for your event design. Three walls are listed in the inventory, with the rental rate charged per wall. Confirm measurements and installation needs before planning your layout.", dimensions: "Wooden wall · Vinyl front · Measurements to confirm" },
  { name: "White Floral Heart Arch", category: "Arches & backdrops", description: "An 8-foot-tall heart-shaped arch covered in white silk flowers. A romantic focal point for vows or an event portrait setting, with a soft white floral finish. Confirm width and installation details with the studio.", dimensions: "8 ft. tall · White silk flowers · Heart shape" },
  { name: "Tall Faux Greenery Tree", category: "Trees & florals", description: "A 10-foot-tall faux greenery tree for bringing a garden-inspired canopy to your celebration. Use as a statement accent or discuss a grouped arrangement with the studio. Each tree is rented individually.", dimensions: "10 ft. tall · Faux greenery" },
  { name: "Gold Metal Arches · Set of Three", category: "Arches & backdrops", description: "A coordinated set of three gold metal arches for a layered ceremony or reception backdrop. The listed rental rate covers the set. Floral runners and chandeliers are available at additional cost; confirm individual arch measurements with the studio.", dimensions: "3 metal arches per set · Gold · Measurements to confirm", unitLabel: "set of 3", review: ["The sheet says ‘Set of 3’, not the number of sets owned. Confirm stock before estimating."] },
  { name: "Adjustable Round-Top Canopy", category: "Arches & backdrops", description: "A round-top canopy with an 8-foot-wide inner top and adjustable height from 8 to 12 feet. A frame for your chosen event styling, with décor customization available at additional cost. Ask the studio for the base rental rate and installation requirements.", dimensions: "8 ft. inner-top width · Height adjusts from 8–12 ft." },
  { name: "Acrylic Tabletop Candelabra", category: "Candlelight", description: "An acrylic candelabra held by a diamond-shaped base stand, bringing a sculptural candlelight detail to the table. Candles are included in the listed rental. Confirm overall height and tabletop clearance with the studio.", dimensions: "Acrylic candelabra · Diamond-shaped base · Candles included" },
  { name: "White or Pink Blossom Tree", category: "Trees & florals", description: "A 6-foot-tall blossom tree in white or pink for a soft floral accent. The sheet lists 12 trees across this inventory entry; color-specific quantities are not supplied. Confirm your preferred color and quantity with the studio.", dimensions: "6 ft. tall · White or pink blossoms · Shared stock across colors", review: ["12 trees total; do not assume 12 of each color."] },
  { name: "White Blossom Column Arch", category: "Arches & backdrops", description: "White columns covered in white blossom flowers form a 10-foot-tall floral arch. A generous floral frame for your event focal point. Customization is available; confirm the design, width and any additional charges with the studio.", dimensions: "10 ft. tall · White columns · White blossom flowers" },
  { name: "Chiavari Chair · Gold, Silver or Clear", category: "Seating", description: "Chiavari chairs in gold, silver or clear, each with a white cushion. The inventory lists 300 chairs in total across this entry, rather than a separate quantity for each finish. Ask the studio to confirm the finish mix for your event.", dimensions: "Gold, silver or clear · White cushion · Shared stock across finishes", review: ["300 chairs total; finish-level quantities are not supplied."] },
  { name: "Clear Glass Ten-Arm Candelabra", category: "Candlelight", description: "A clear glass candelabra with ten arms for a layered candlelight display. The sheet lists ten pieces in this style. Ask the studio for dimensions, the rental rate and whether candles are included before planning your tablescape.", dimensions: "10 arms · Clear glass · Height and inclusions to confirm" },
  { name: "Cream Tufted Velvet Chair", category: "Seating", description: "A cream tufted chair with velvet upholstery and gold metal legs. A softly textured seat for a statement event arrangement. Confirm the chair’s measurements and placement requirements with the studio.", dimensions: "Cream velvet · Tufted upholstery · Gold metal legs" },
  { name: "White Upholstered Chair", category: "Seating", description: "A white chair with soft upholstery and gold metal legs, offering a light-toned seat with a metallic accent. Two chairs are listed in the inventory. Ask the studio to confirm dimensions and fabric details.", dimensions: "White upholstery · Gold metal legs · Measurements to confirm" },
  { name: "Box-Wall Backdrop", category: "Decorative walls", description: "An 8 × 4 box-wall backdrop offered in white, black or a marble-stone finish. The source does not specify the measurement unit or quantities by finish. Confirm the exact size, finish, stock and rental rate with the studio before designing around this piece.", dimensions: "8 × 4 as listed · Unit to confirm · White, black or marble-stone finish", review: ["No price, stock or measurement unit supplied."] },
  { name: "Display Column", category: "Pedestals", description: "Display columns in black or white, with size-specific materials, quantities and rental rates listed in the inventory. Finish-specific quantities are not supplied; confirm your preferred finish with the studio.", dimensions: "Black or white · Confirm finish allocation" },
  { name: "Custom-Color Semicircular Floral Arch", category: "Arches & backdrops", description: "A semicircular floral arch with a customizable color direction. Discuss the floral palette with the studio to coordinate the arch with your event setting. Dimensions and the scope of customization should be confirmed before booking.", dimensions: "Semicircular shape · Customizable floral color · Measurements to confirm" },
  { name: "Black & Gold Sweetheart Table", category: "Sweetheart Tables", description: "A sweetheart table with a black body and gold acrylic top, creating a high-contrast focal point for your reception. Confirm the table’s dimensions and seating layout with the studio.", dimensions: "Black body · Gold acrylic top · Measurements to confirm" },
  { name: "Silver Mirror & Gold Stage Façade", category: "Stage facades", description: "A silver-mirror and gold box stage façade composed of four columns and two long boxes. The columns measure 24 inches wide × 12 inches deep × 48 inches tall; the long boxes measure 96 inches wide × 12 inches deep × 32 inches tall. The listed rate is for the façade entry; confirm package contents, stock and installation with the studio.", dimensions: "4 columns: 24 × 12 × 48 in. · 2 boxes: 96 × 12 × 32 in.", unitLabel: "façade", review: ["Component quantities describe the façade; they do not establish available façade packages."] },
  { name: "Stage Façade · Unconfirmed Entry", category: "Stage facades", description: "The source contains a second Stage Facade entry with no description, price, stock or image. Retained as an archived source record for owner review; it is not assumed to be a separate rentable item.", dimensions: "Details not supplied", archived: true, review: ["Possible duplicate of the preceding stage façade. Confirm identity before publishing."] },
];

const readMoney = (value: string) => {
  const match = value.trim().replaceAll(",", "").match(/^\$?(\d+(?:\.\d{1,2})?)(?:\s+each)?$/i);
  return match && Number(match[1]) > 0 ? Number(match[1]) : null;
};

// Pooled finish/color counts never promise availability of a specific variant.
const confirmationRules: Record<number, string> = {
  0: "Confirm the exact candelabra style, dimensions and inclusions before allocating these pieces.",
  8: "Confirm complete sets of three arches. Three component arches do not establish three available sets.",
  11: "The 12 blossom trees share stock across white and pink. Confirm the requested color allocation with the studio.",
  13: "The 300 Chiavari chairs share stock across gold, silver and clear. Confirm finish-specific quantities with the studio.",
  17: "Confirm backdrop size, measurement units, finish and stock. White, black and marble finishes do not have separate listed quantities.",
  18: "This size shares stock across black and white columns. Confirm finish allocation; do not assume the listed count for each color.",
  21: "Verify complete façade packages and installation. Four columns and two boxes describe components, not the number of rentable packages.",
};

export const inventoryAttachmentProducts: Product[] = inventorySheet.rows.flatMap((row, index) => {
  const copy = editorial[index];
  if (!copy) throw new Error("The attached inventory changed. Review its source-to-product mapping before publishing.");
  const record = index + 1;
  const rawPrice = readMoney(row[4] ?? "");
  const rawStock = /^\d+$/.test(row[1] ?? "") ? Number(row[1]) : null;
  const base: Product = {
    id: `GD-INV-${String(record).padStart(3, "0")}`,
    ...copy, price: rawPrice ?? 0, stock: rawStock ?? 0,
    priceOnRequest: rawPrice === null, stockUnconfirmed: rawStock === null,
    availabilityOnRequest: !!confirmationRules[index], availabilityNote: confirmationRules[index] ?? "",
    image: "", images: [], active: !copy.archived, unitLabel: copy.unitLabel ?? "piece",
    source: { importId: inventoryImportId, file: inventorySourceName, record, line: inventorySheet.rowNumbers[index], originalName: row[0], originalDescription: row[2] ?? "", originalPrice: row[4] ?? "", originalAvailability: row[1] ?? "", reviewNotes: copy.review ?? [] },
  };
  // The column variants are actual source rows embedded in the description.
  // Extract, rather than duplicate, their sizes, rates, stock and materials.
  if (index === 18) {
    const variants = [...(row[2] ?? "").matchAll(/(\d+)x(\d+)"\s+\$(\d+(?:\.\d+)?)\s+(\d+)\s+(Wood|Fiber Glass)/g)];
    if (variants.length !== 4) throw new Error("Review the four column variants in the attached inventory.");
    return variants.map(match => ({
      ...base, id: `${base.id}-${match[2]}`, name: `${match[1]} × ${match[2]} in. ${match[5] === "Wood" ? "Wood" : "Fiberglass"} Display Column`,
      price: Number(match[3]), stock: Number(match[4]), priceOnRequest: false, stockUnconfirmed: false,
      description: `A ${match[1]} × ${match[2]}-inch ${match[5] === "Wood" ? "wooden" : "fiberglass"} display column offered in black or white. Use it to give a floral arrangement or display a defined place in your event setting. The listed stock is shared across finishes; confirm the color allocation with the studio.`,
      dimensions: `${match[1]} × ${match[2]} in. as listed · ${match[5] === "Wood" ? "Wood" : "Fiberglass"} · Black or white`,
    }));
  }
  return [base];
});

// Add safety defaults to installed/released SKUs, preserving owner rates,
// counts, copy and explicit reviewed decisions (including a saved false).
export function applyInventoryReviewRules(product: Product): Product {
  const template = inventoryAttachmentProducts.find(item => item.id === product.id);
  if (!template?.availabilityOnRequest || product.availabilityOnRequest !== undefined) return product;
  return { ...product, availabilityOnRequest: true, availabilityNote: product.availabilityNote ?? template.availabilityNote };
}

// Stable source SKUs make installation idempotent. Existing records, including
// owner edits and archived items, win; repeated human names are never merged.
export function addInventoryAttachment(existing: Product[]) {
  const ids = new Set(existing.map(product => product.id.toLowerCase()));
  return [...existing, ...inventoryAttachmentProducts.filter(product => !ids.has(product.id.toLowerCase()))];
}

export const publishedAttachmentProducts = inventoryAttachmentProducts.filter(product => product.active);
