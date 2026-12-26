import test from "node:test";
import assert from "node:assert/strict";
import {createSyntheticProductImageStage} from "./product-image-stage.mjs";
const frame=()=>({width:2,height:2,pixels:new Uint8Array([
  20,30,40,255, 100,120,140,255,
  90,80,70,255, 160,140,100,255
])});
const mask=new Uint8Array([0,255,0,255]);
const synthetic={kind:"synthetic",ownerId:"owner_a",epoch:"epoch_1"};
async function fixture(opts={}){
 let scope=synthetic;
 const source=frame();
 const stage=await createSyntheticProductImageStage({source,mask,currentOwner:()=>scope,...opts});
 return {stage,source,switchTo(next){scope=next}};
}
test("no valid segmentation mask means no derived image",async()=>{
 for(const value of [undefined,new Uint8Array([255,255,255,255]),new Uint8Array([0,0,0,0]),new Uint8Array([0,128,0,255]),new Uint8Array([0,255])]){
  const {stage}=await fixture({mask:value});
  assert.equal(stage.plan().status,"needs-valid-mask");
  assert.deepEqual(await stage.generateMore(),{status:"needs-valid-mask",options:[]});
  assert.equal(stage.plan().stages.find(s=>s.stage==="product-isolation").status,"needs-valid-mask");
 }
});
test("actual white studio composite preserves masked geometry and adjusts exposure only",async()=>{
 const {stage,source}=await fixture();
 const group=await stage.generateMore();
 const [a,b]=group.options;
 assert.equal(group.status,"owner-review-required");assert.equal(a.id,"neutral");assert.equal(b.id,"soft-lift");
 assert.deepEqual([...a.raster.pixels],[255,255,255,255,100,120,140,255,255,255,255,255,160,140,100,255]);
 assert.deepEqual([...b.raster.pixels],[255,255,255,255,106,127,148,255,255,255,255,255,170,148,106,255]);
 assert.deepEqual(stage.original(),source);assert.equal(a.receipt.sourceSha256,b.receipt.sourceSha256);
 assert.notEqual(a.receipt.outputSha256,b.receipt.outputSha256);assert.equal(a.receipt.geometry,"unchanged-uniform-scale");
 assert.equal(a.receipt.perspective,"not-performed");assert.equal(a.receipt.segmentation,"caller-mask-only");
 assert.equal(stage.plan().stages.find(s=>s.stage==="perspective").status,"unsupported-no-verified-geometry");
});
test("uniform enlargement duplicates existing pixels; no invented details or geometry",async()=>{
 const {stage}=await fixture();
 await stage.generateMore();const pair=await stage.generateMore();
 const up=pair.options.find(o=>o.id==="neutral-2x");
 assert.equal(up.raster.width,4);assert.equal(up.raster.height,4);
 const pixel=(x,y)=>[...up.raster.pixels.slice((y*4+x)*4,(y*4+x)*4+4)];
 assert.deepEqual(pixel(0,0),[255,255,255,255]);assert.deepEqual(pixel(1,1),pixel(0,0));
 assert.deepEqual(pixel(2,0),[100,120,140,255]);assert.deepEqual(pixel(3,1),pixel(2,0));assert.equal(up.receipt.detail,"no-new-detail");
});
test("A/B approval requires exact receipt, records local treatment preference and supports restore",async()=>{
 const {stage,source}=await fixture(),pair=await stage.generateMore(),a=pair.options[0];
 assert.throws(()=>stage.approve({confirmed:false,id:a.id,receiptDigest:a.receiptDigest}),/approval/);
 assert.throws(()=>stage.approve({confirmed:true,id:a.id,receiptDigest:"incorrect"}),/approval/);
 assert.deepEqual(stage.localFeedback(),[]);
 const accepted=stage.approve({confirmed:true,id:a.id,receiptDigest:a.receiptDigest});
 assert.equal(accepted.status,"owner-selected-synthetic");assert.equal(accepted.publication,"none");
 assert.deepEqual(stage.localFeedback(),[{ownerId:"owner_a",treatment:"neutral",outcome:"selected"},{ownerId:"owner_a",treatment:"soft-lift",outcome:"rejected"}]);
 assert.equal(stage.approve({confirmed:true,id:a.id,receiptDigest:a.receiptDigest}).status,"already-selected");
 assert.equal(stage.localFeedback().length,2);
 assert.throws(()=>stage.rollback({confirmed:false}),/rollback confirmation/);
 const restored=stage.rollback({confirmed:true});assert.deepEqual(restored.raster,source);
 assert.equal(restored.publication,"none");assert.equal(stage.localFeedback().at(-1).outcome,"rolled-back");
});
test("owner-local approved catalog style ranks options and rejected treatments down",async()=>{
 const {stage}=await fixture({priorLocalFeedback:[{ownerId:"owner_a",treatment:"soft-dim",outcome:"selected"},{ownerId:"owner_a",treatment:"neutral",outcome:"rejected"}]});
 const pair=await stage.generateMore();
 assert.equal(pair.options[0].id,"soft-dim");assert.equal(pair.options[1].id,"soft-lift");
 assert.equal(stage.localFeedback().length,2);
 await assert.rejects(fixture({priorLocalFeedback:[{ownerId:"other",treatment:"neutral",outcome:"selected"}]}),/same synthetic owner/);
});
test("fresh A/B pairs are bounded and never repeat a treatment",async()=>{
 const {stage}=await fixture(),seen=new Set();
 for(let i=0;i<3;i++){const result=await stage.generateMore();assert.equal(result.options.length,2);for(const option of result.options){assert.ok(!seen.has(option.id));seen.add(option.id);}}
 assert.equal(seen.size,6);assert.deepEqual(await stage.generateMore(),{status:"treatments-exhausted",options:[]});
});
test("caller mutation cannot change original, mask, generated output or approval",async()=>{
 const copiedMask=new Uint8Array(mask),{stage,source}=await fixture({mask:copiedMask}),original=stage.original();
 copiedMask.fill(0);source.pixels.fill(0);original.pixels.fill(0);
 const pair=await stage.generateMore(),option=pair.options[0],before=Array.from(option.raster.pixels);
 option.raster.pixels.fill(0);option.receipt.ownerStage="changed";
 const accepted=stage.approve({confirmed:true,id:option.id,receiptDigest:option.receiptDigest});
 assert.deepEqual([...accepted.option.raster.pixels],before);
 assert.deepEqual(stage.original(),frame());
});
test("scope change revokes old stage and does not expose feedback or images",async()=>{
 const {stage,switchTo}=await fixture(),pair=await stage.generateMore();
 switchTo({...synthetic,ownerId:"other",epoch:"epoch_2"});
 assert.throws(()=>stage.approve({confirmed:true,id:pair.options[0].id,receiptDigest:pair.options[0].receiptDigest}),/scope changed/);
 assert.throws(()=>stage.original(),/revoked/);assert.throws(()=>stage.localFeedback(),/revoked/);
 switchTo(synthetic);assert.throws(()=>stage.plan(),/revoked/);
});
test("scope switch during async comparison prevents partial candidates",async()=>{
 const {stage,switchTo}=await fixture();const promise=stage.generateMore();
 switchTo({...synthetic,epoch:"epoch_2"});await assert.rejects(promise,/scope changed/);
 assert.throws(()=>stage.localFeedback(),/revoked/);
});
test("no real provider/context, invalid raster or fabricated feedback accepted",async()=>{
 await assert.rejects(fixture({currentOwner:()=>({...synthetic,kind:"production"})}),/Synthetic owner/);
 await assert.rejects(fixture({source:{width:5000,height:1,pixels:new Uint8Array(4)}}),/Bounded decoded RGBA/);
 await assert.rejects(fixture({source:{width:2,height:2,pixels:"data:image/png"}}),/Bounded decoded RGBA/);
 await assert.rejects(fixture({priorLocalFeedback:[{ownerId:"owner_a",treatment:"nonexistent",outcome:"selected"}]}),/same synthetic owner/);
});
