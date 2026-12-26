import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";

// Execute the real CSV parser and inventory mapping without Vite's ?raw
// plugin. The parser's unrelated photo/commitment branches must not be invoked.
const dataUrl = source => "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const read = path => readFile(new URL(path, import.meta.url), "utf8");
const root = "../apps/vite/client/";
const csv = await read(root + "data/attachments/INVENTORY_-_Sheet1-35e7dc2d.csv");
const importer = (await read(root + "lib/rental-import.ts"))
  .replace('import { photographKey } from "./photograph-key";', 'const photographKey = () => { throw new Error("Photo import is not used by this test"); };')
  .replace('import { peakCommitment } from "./product-workflow";', 'const peakCommitment = () => { throw new Error("Booking import is not used by this test"); };');
const importerUrl = dataUrl(stripTypeScriptTypes(importer));
const source = (await read(root + "data/inventory-sheet.ts"))
  .replace('import sourceCsv from "./attachments/INVENTORY_-_Sheet1-35e7dc2d.csv?raw";', 'const sourceCsv = ' + JSON.stringify(csv) + ';')
  .replace('"../lib/rental-import"', JSON.stringify(importerUrl));
const { inventorySheet, inventoryAttachmentProducts: products, publishedAttachmentProducts, addInventoryAttachment } = await import(dataUrl(stripTypeScriptTypes(source)));
const { matchSourceProducts, isCatalogDemo, catalogDemoLabels } = await import(dataUrl(stripTypeScriptTypes(await read(root + "lib/inventory-source-review.ts"))));

// Transcribed from all three pages of INVENTORY - Sheet1.pdf. Whitespace
// differences between the table layout and CSV are ignored, not the values.
const pdf = [
  [1,"Candelabras","8","",""],
  [1,"Candelabras","12",'60" tall Floor standing Candelabras in gold with glass cylinders. (Box and candles rent separated)',"$100.00"],
  [1,"Infinity chairs","24","Gold metal chairs with off white cushion","$10 each"],
  [1,"Infinity Table","1","Gold Table","$165.00"],
  [1,"Greenery Arch","1","Metal base with curlive willow branches covered with mixed faux greenery 10 ft. tall by 6 ft wide Floral customization available","$550"],
  [1,"Black walls","3","Wooden walls with a vynil front cover","$175.00 each"],
  [1,"Heart shape arch","1","White silk flowers 8ft tall arch","450"],
  [1,"Green Trees","4","10 Ft Tall faux greenery trees","250 Each"],
  [2,"Gold Arches","Set of 3","A beautiful set of 3 metal arches in gold, (Floral runners and chandeliers available at extra cost)","450"],
  [2,"Round top Canopy","1","8 ft wide inner top, Adjustable height from 8 to 12 ft decor customization in any style you like available at extra cost.",""],
  [2,"Table top candelabra","10","Diamond shape base stand holding an acrylic candelabra (candles included)","$75.00 each"],
  [2,"Blossom Trees","12","6 ft tall blossom trees in whiteor or pink","$120.00 each"],
  [2,"Blossom Arch","1","White columns covered by bautiful blossom flowers, all white 10 Ft. Tall Customization available","$950.00"],
  [2,"Chivary Chairs","300","Gold,Silver, and Clear chivary chairs with white cushion","$6.50 each"],
  [2,"Candelabras","10","10 arm candelabras (clear glass)",""],
  [2,"Chairs","6","CreamTufted Velvet Upholstered Chair with Gold Metal Legs","$100"],
  [3,"Chairs","2","White | Elegant Design, Gold Metal Legs, Soft Upholstery,","$65"],
  [3,"Backdrops","","8x4 box walls used for backdrops in white, black, marble stone,",""],
  [3,"Columns","","Wooden columns in black or white Size Availability Material 12x24\" $12 14 Wood 12x36\" $20 2 Wood 12x48\" $30 4 Wood 14x60\" $45 6 Fiber Glass",""],
  [3,"Arch","1","Semi circular floral arch, (color customizable)","$450"],
  [3,"Black Table","1","Black body with gold acrylic top sweetheart table","$100"],
  [3,"Stage Facade","","Silver mirror and gold box facade 4 columns 24\" wide, 12\" deep x 48\" Tall 2 long box 96\" wide, 12\" deep x 32\" Tall","$950"],
  [3,"Stage Facade","","",""],
];
const normalize = value => value.trim().replace(/\s+/g," ");

test("all 23 CSV records match three PDF source pages, with missing fields intact", () => {
  assert.equal(inventorySheet.rows.length, pdf.length);
  for (const [index, [page, name, stock, details, rate]] of pdf.entries()) {
    const row = inventorySheet.rows[index];
    assert.deepEqual(row.map(normalize), [name,stock,details,"",rate].map(normalize), `PDF page ${page} record ${index + 1}`);
  }
});
test("actual mapping preserves all 26 distinct SKUs, 25 active, 1 archived and original source fields", () => {
  assert.equal(products.length, 26);
  assert.equal(new Set(products.map(p => p.id)).size, 26);
  const expectedSkus = Array.from({length:23},(_,i)=>String(i+1).padStart(3,"0")).flatMap(code=>code==="019"?["24","36","48","60"].map(size=>`GD-INV-019-${size}`):[`GD-INV-${code}`]);
  assert.deepEqual(products.map(p=>p.id),expectedSkus);
  assert.equal(publishedAttachmentProducts.length, 25);
  assert.deepEqual(products.filter(p => !p.active).map(p => p.id), ["GD-INV-023"]);
  for (const p of products) {
    const source = pdf[p.source.record - 1];
    assert.equal(p.source.originalName, source[1]);
    assert.equal(normalize(p.source.originalAvailability), normalize(source[2]));
    assert.equal(normalize(p.source.originalDescription), normalize(source[3]));
    assert.equal(normalize(p.source.originalPrice), normalize(source[4]));
    assert.equal(p.image, "");
    assert.deepEqual(p.images, []);
    if (p.source.record !== 19) {
      assert.equal(p.stockUnconfirmed, !/^\d+$/.test(source[2]));
      assert.equal(p.stock, /^\d+$/.test(source[2]) ? Number(source[2]) : 0);
      assert.equal(p.priceOnRequest, !source[4]);
      assert.equal(p.price, source[4] ? Number(source[4].replace(/\$/g,"").replace(/\s+each$/i,"")) : 0);
    }
  }
});
test("column variants keep exact size/rate/count, pooled finishes and sets are not assigned invented stock", () => {
  assert.deepEqual(products.filter(p => p.source.record === 19).map(p => [p.id, p.price, p.stock]), [
    ["GD-INV-019-24",12,14], ["GD-INV-019-36",20,2], ["GD-INV-019-48",30,4], ["GD-INV-019-60",45,6],
  ]);
  for (const id of ["GD-INV-009","GD-INV-012","GD-INV-014","GD-INV-018","GD-INV-022"]) assert.equal(products.find(p => p.id === id).availabilityOnRequest, true);
  assert.equal(products.find(p => p.id === "GD-INV-009").stockUnconfirmed, true);
  assert.equal(products.find(p => p.id === "GD-INV-022").stockUnconfirmed, true);
});
test("source review finds installed owner edits and archive without restoring missing/ambiguous records", () => {
  const edited = {...products[0], name:"Owner wording", active:false, source:undefined};
  const duplicates = [{...products[1]}, {...products[1], id:products[1].id.toLowerCase()}];
  const existing = [edited, ...duplicates];
  const review = matchSourceProducts(products, existing);
  assert.strictEqual(review[0].installed, edited);
  assert.equal(review[0].installed.active, false);
  assert.equal(review[1].status, "ambiguous");
  assert.equal(review[2].status, "not-installed");
  assert.equal(existing.length, 3);
  assert.strictEqual(addInventoryAttachment([edited])[0], edited);
});
test("demo labels apply only with explicit null-profile/local previews and both parameters", () => {
  const query = "?studioPreview=1&catalogDemo=1";
  assert.equal(isCatalogDemo({firebase:null}, query, true), true);
  for (const [manifest, search, local] of [
    [{firebase:{}},query,true], [{},query,true], [{firebase:null},query,false],
    [{firebase:null},"?catalogDemo=1",true], [{firebase:null},"?studioPreview=1",true],
    [{firebase:null},query+"&published=1",true],
  ]) assert.equal(isCatalogDemo(manifest, search, local), false);
});
test("demo values are display strings, preserve real prices/quantities and never mutate product records", () => {
  const before = JSON.stringify(products);
  for (const p of products) {
    const demo = catalogDemoLabels(p);
    assert.equal(demo.exampleRate, p.priceOnRequest ? "DEMO $100 / day" : null);
    assert.equal(demo.exampleQuantity, p.stockUnconfirmed ? "DEMO quantity 1 · unconfirmed" : null);
  }
  assert.equal(catalogDemoLabels({price:10, stock:0}).exampleQuantity, null);
  assert.equal(JSON.stringify(products), before);
});
