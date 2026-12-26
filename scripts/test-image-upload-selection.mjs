import test from "node:test";
import assert from "node:assert/strict";
import { finishImageBatch, sameImageSelection, publicImageUrl } from "../apps/vite/client/lib/image-upload-selection.ts";
const a="a",b="b",c="c";
test("ordered selection and cover are not silently replaced during preparation",()=>{
  assert(sameImageSelection([a,b],[a,b]));
  for(const current of [[b,a],[a],[c,b],[]]) assert.deepEqual(finishImageBatch([a,b],current,[c],4,false),{status:"stale"});
  assert.deepEqual(finishImageBatch([a,b],[a,b],[c],4,true),{status:"stale"});
});
test("duplicate uploads never occupy additional slots and preserve lead order",()=>{
  assert.deepEqual(finishImageBatch([a],[a],[a,b,b,c],4,false),{status:"ready",images:[a,b,c],duplicates:2});
  assert.deepEqual(finishImageBatch([a],[a],[a],4,false),{status:"ready",images:[a],duplicates:1});
  assert.deepEqual(finishImageBatch([a,a],[a,a],[a,b],4,false),{status:"ready",images:[a,a,b],duplicates:1});
});
test("changed capacity keeps prior images and rejects an overflowing batch",()=>{
  assert.deepEqual(finishImageBatch([a],[a],[b,c],2,false),{status:"limit"});
});
test("hosted image previews require public HTTPS and no embedded credentials",()=>{
  assert.equal(publicImageUrl(" https://images.example.invalid/photo.jpg "),"https://images.example.invalid/photo.jpg");
  for(const value of ["", "https://user@images.example.invalid/a", "https://user:pass@images.example.invalid/a", "http://images.example.invalid/a", "//images.example.invalid/a", "file:///tmp/a", "data:image/jpeg;base64,AB", "not a URL"]) assert.equal(publicImageUrl(value),null);
});
