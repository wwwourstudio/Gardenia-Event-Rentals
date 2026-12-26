import assert from "node:assert/strict";
import test from "node:test";
import { suggestPublicSearches, searchPublicCatalog, type PublicSearchResult } from "../apps/vite/client/lib/public-search-discovery";
const make = (id: string, title: string, detail: string, keywords: string): PublicSearchResult => ({ id,title,detail,keywords,to:"/synthetic-qa",section:"Rental pieces",className:"search-qa" });
const catalog = [
  make("1","Candelabra", "Candlelight", "Candle lighting for flowers"),
  make("2","Candlelight", "Candlelight", "Candles for floral events"),
  make("3","Flowers", "Flowers", "Fresh flower arrangements"),
  make("4","Garden arches", "Arches", "White arch frames"),
];
test("display labels and canonical aliases do not repeat in suggested searches", () => {
  const items = suggestPublicSearches(catalog,"","candlelight flowers");
  assert.ok(items.length > 0);
  assert.equal(new Set(items.map(item=>item.label.toLowerCase())).size,items.length);
  assert.equal(items.filter(item=>item.label.toLowerCase()==="candlelight").length,1);
  assert.equal(items.find(item=>item.label==="Candlelight")?.query,"candle");
});
test("current query and equivalent aliases are not offered again", () => {
  for (const query of ["candle", "Candlelight", "CANDLES"]) {
    assert.ok(!suggestPublicSearches(catalog,query,"candlelight").some(item=>item.label.toLowerCase()==="candlelight"));
  }
});
test("search itself still returns the matching planned items", () => {
  const ids = searchPublicCatalog(catalog,"Candlelight","").map(item=>item.id);
  assert.ok(ids.includes("1") && ids.includes("2"));
});
