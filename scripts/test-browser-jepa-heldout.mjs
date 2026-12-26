// Runs the actual existing worker command handler against synthetic public description
// fixtures in Node, without a browser, customer information, network or provider AI.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const source = name => readFileSync(new URL("../apps/vite/client/lib/"+name, import.meta.url), "utf8");
// The worker uses Vite's extensionless TypeScript imports. Load the unchanged
// source with Node's built-in type stripper and resolve only this import in-memory.
const url = text => "data:text/javascript,"+encodeURIComponent(text);
const model = url(stripTypeScriptTypes(source("browser-jepa-model.ts")));
const worker = url(stripTypeScriptTypes(source("browser-jepa.worker.ts")).replace("./browser-jepa-model",model));
const { corpusFingerprint, metadataTokens, metadataSimilarity, isJepaCheckpoint } = await import(model);
const messages = [];
globalThis.postMessage = value => messages.push(value);
await import(worker);
const send = async data => { messages.length = 0; await globalThis.onmessage({data}); return [...messages]; };
const descriptions = [
  "romantic garden rose floral ivory wedding ceremony arch",
  "outdoor garden floral pastel arbor greenery reception",
  "blush peony garden ivory romantic wedding arrangement",
  "garden roses botanical wedding ceremony greenery arch",
  "modern black white minimalist steel architectural event",
  "sleek modern metal black sculpture monochrome ceremony",
  "black white contemporary angular modern industrial backdrop",
  "minimalist modern black geometric metal event stage",
  "rustic wood amber vintage farm table lantern",
  "warm rustic farmhouse wood candle lantern harvest",
  "wooden vintage rustic copper amber dining candle",
  "rustic amber wood lantern outdoor farm reception",
];
const documents=descriptions.map((text,index)=>({id:"synthetic:"+index,tokens:metadataTokens(text)}));
const corpusKey=corpusFingerprint(documents);
assert.equal((await send({type:"health"}))[0].type,"healthy");
assert.equal((await send({type:"train",corpusKey:"bad",documents}))[0].type,"error");
const training=await send({type:"train",corpusKey,documents});
const checkpoint=training.at(-1).checkpoint;
assert.equal(training.at(-1).type,"complete");
assert.ok(isJepaCheckpoint(checkpoint));
assert.ok(checkpoint.metrics.heldOutRecords>0);
assert.ok(Number.isFinite(checkpoint.metrics.heldOut));
const evaluation=[
  {query:"romantic garden ceremony",expected:"garden"},
  {query:"black modern backdrop",expected:"modern"},
  {query:"rustic wooden lantern",expected:"rustic"},
];
const candidates=[
  {id:"garden",text:"romantic garden roses blossoming ceremony"},
  {id:"modern",text:"contemporary black minimalist modern stage"},
  {id:"rustic",text:"rustic wooden harvest lantern dining"},
];
let learnedHits=0,tokenHits=0,combinedHits=0;
const baseline=(query,text)=>metadataTokens(query).filter(token=>metadataTokens(text).includes(token)).length*3;
for (const {query,expected} of evaluation) {
  const reply=(await send({type:"infer",checkpoint,query,documents:candidates}))[0];
  assert.equal(reply.type,"inference");
  assert.equal(reply.scores.length,candidates.length);
  for (const [index,item] of reply.scores.entries()) {
    assert.equal(item.id,candidates[index].id);
    assert.ok(Math.abs(item.score-metadataSimilarity(checkpoint,query,candidates[index].text))<1e-10);
    assert.ok(item.score>=-1&&item.score<=1);
  }
  const order=(fn)=>[...candidates].sort((a,b)=>fn(b)-fn(a))[0].id;
  const learned=doc=>reply.scores.find(item=>item.id===doc.id).score;
  learnedHits+=Number(order(learned)===expected);
  tokenHits+=Number(order(doc=>baseline(query,doc.text))===expected);
  combinedHits+=Number(order(doc=>baseline(query,doc.text)+learned(doc)*1.5)===expected);
}
assert.equal((await send({type:"infer",checkpoint,query:"",documents:candidates}))[0].type,"error");
assert.equal((await send({type:"infer",checkpoint:{...checkpoint,schema:999},query:"garden",documents:candidates}))[0].type,"error");
assert.equal((await send({type:"infer",checkpoint,query:"garden",documents:[candidates[0],candidates[0]]}))[0].type,"error");
console.log(JSON.stringify({heldOut:checkpoint.metrics.heldOut,meanBaseline:checkpoint.metrics.meanBaseline,holdoutRecords:checkpoint.metrics.heldOutRecords,spread:checkpoint.metrics.spread,learnedHits,tokenHits,combinedHits,total:3}));
assert.equal(combinedHits,tokenHits,"bounded learned contribution should not degrade the simple fixture baseline");
