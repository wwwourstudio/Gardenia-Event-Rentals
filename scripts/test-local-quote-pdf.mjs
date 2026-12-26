import test from "node:test";
import assert from "node:assert/strict";
import { jsPDF } from "jspdf";
import { visibleQuoteText, isLocalQuoteImage, writePlainQuotePdf } from "../apps/vite/client/lib/export-quote.ts";

test("visible quote text keeps all amounts and terms without reverse calculating", () => {
  const fixture = "Gold chair\t2\t$10\t$20\r\nRental items subtotal\t$20\nDelivery · flat fee\t$15\nTax 8%\t$2.80\nEstimated total · USD\t$37.80\nMinimum payment after approval\t$10\nBalance after minimum payment\t$27.80\n$100 delivery rental minimum · not yet met\nAdd $80 in adjusted rentals; no minimum-order surcharge is added.\nDamage waiver terms · owner supplied\nNo reservation or payment received.";
  const text = visibleQuoteText(fixture);
  for (const expected of ["Gold chair | 2 | $10 | $20", "$37.80", "$27.80", "$100 delivery rental minimum", "Add $80", "Damage waiver terms", "No reservation or payment received."]) assert.ok(text.includes(expected), expected);
  const pdf = new jsPDF({ compress:false });
  writePlainQuotePdf(pdf,[text]);
  const file = pdf.output();
  assert.ok(file.startsWith("%PDF-"));
  for (const expected of ["$20","$15","$2.80","$37.80","$10","$27.80","$100","Add $80","Damage waiver terms","No reservation or payment received."]) assert.ok(file.includes(expected), expected);
});
test("external images are never selected for the local styled estimate", () => {
  const base = "https://preview.invalid/rentals";
  assert.equal(isLocalQuoteImage("/photo.png",base),true);
  assert.equal(isLocalQuoteImage("https://preview.invalid/logo.png",base),true);
  assert.equal(isLocalQuoteImage("data:image/png;base64,AA",base),true);
  assert.equal(isLocalQuoteImage("blob:https://preview.invalid/local",base),true);
  assert.equal(isLocalQuoteImage("https://external.invalid/photo.png",base),false);
  assert.equal(isLocalQuoteImage("",base),false);
});
test("long estimates paginate rather than dropping rows or terms", () => {
  const pdf = new jsPDF({ compress:false });
  const rows=Array.from({length:150},(_,i)=>`Item ${i} | 1 | $10 | $10`);
  writePlainQuotePdf(pdf,[rows.join("\n")+"\nFinal terms and balance $1500"]);
  assert.ok(pdf.getNumberOfPages()>2);
  const file=pdf.output();
  for(const row of rows) assert.ok(file.includes(row),row);
  assert.ok(file.includes("Final terms and balance $1500"));
});
