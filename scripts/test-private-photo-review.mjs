import assert from "node:assert/strict";
import test from "node:test";
import {parsePrivatePhotoManifest,inspectReferenceRaster,verifyPrivatePhotoReference,MAX_PHOTO_BYTES,MAX_REVIEW_FILES} from "../apps/vite/client/lib/private-photo-review.ts";
// Synthetic 1×1 pixel fixture; no owner source photographs or external files.
const tiny=Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nV0AAAAASUVORK5CYII=","base64"));
const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",tiny))).map(v=>v.toString(16).padStart(2,"0")).join("");
const row={sku:"GD-INV-003",file:"synthetic.png",sha256:sha,review:"Synthetic source only"};
test("strict exact SKU matches and ambiguous duplicate/case variant inventory IDs fail closed",()=>{
 assert.deepEqual(parsePrivatePhotoManifest({photos:[row]},["GD-INV-003"]).references,[row]);
 for(const ids of [[],["gd-inv-003"],["GD-INV-003","GD-INV-003"],["GD-INV-003","gd-inv-003"]])assert.equal(parsePrivatePhotoManifest({photos:[row]},ids).references.length,0);
});
test("manifest rejects paths, bad metadata, duplicate hashes and oversized lists",()=>{
 for(const patch of [{file:"../photo.png"},{file:"https://example.invalid/x.png"},{sha256:"wrong"},{review:""},{variant:""}])assert.equal(parsePrivatePhotoManifest({photos:[{...row,...patch}]},[row.sku]).references.length,0);
 assert.equal(parsePrivatePhotoManifest({photos:[row,{...row,file:"copy.png"}]},[row.sku]).references.length,1);
 for(const photos of [[],Array(MAX_REVIEW_FILES+1).fill(row)])assert.throws(()=>parsePrivatePhotoManifest({photos},[row.sku]));
});
test("raster dimension bound and real local digest verification preserve exact synthetic bytes",async()=>{
 assert.deepEqual(inspectReferenceRaster(tiny),{type:"image/png",width:1,height:1});
 const huge=tiny.slice();new DataView(huge.buffer).setUint32(16,5000);assert.equal(inspectReferenceRaster(huge),null);
 const file=new File([tiny],row.file,{type:"image/png"});const verified=await verifyPrivatePhotoReference(row,file);
 assert(verified);assert.deepEqual(new Uint8Array(await verified.blob.arrayBuffer()),tiny);
 for(const bad of [new File([tiny],"other.png",{type:"image/png"}),new File([tiny],row.file,{type:"image/jpeg"}),new File([new Uint8Array(MAX_PHOTO_BYTES+1)],row.file,{type:"image/png"})])assert.equal(await verifyPrivatePhotoReference(row,bad),null);
 assert.equal(await verifyPrivatePhotoReference({...row,sha256:"0".repeat(64)},file),null);
});
