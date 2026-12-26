import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { browserJepaScope } from "../apps/vite/client/lib/browser-jepa-scope.ts";
import { editorialSources, rankEditorialTopics } from "../apps/vite/client/lib/editorial-topic-ranking.ts";
import { prepareEditorial } from "../apps/vite/client/lib/editorial-preparation.ts";
import { editorialApprovalSignature, canPublishPreparedArticle } from "../apps/vite/client/lib/editorial-review.ts";

const albums = [
  {id:"modern",title:"Modern forms",description:"Black metal details and clean lines.",category:"Celebrations",coverId:"m1",published:true,privateNote:"NOT PUBLIC"},
  {id:"floral",title:"Floral ceremony",description:"White blossoms and greenery.",category:"Florals",coverId:"f1",published:true,privateNote:"NOT PUBLIC"},
  {id:"draft",title:"PRIVATE ALBUM",description:"Private person 2040",category:"Weddings",coverId:"d1",published:false},
];
const entries = [
  {id:"m1",title:"Modern frame",note:"Black metal lines.",alt:"Black metal frame",image:"/modern.jpg",galleryId:"modern",published:true,automation:{private:"NOT PUBLIC"}},
  {id:"f1",title:"White blossoms",note:"White flowers are visible beside green foliage.",alt:"White blossoms and foliage",image:"/floral.jpg",galleryId:"floral",published:true},
  {id:"f2",title:"PRIVATE PHOTO",note:"Secret person 2042 and $555",alt:"not public",image:"/private.jpg",galleryId:"floral",published:false},
  {id:"d1",title:"UNPUBLISHED ALBUM PHOTO",note:"Secret",alt:"private",image:"/draft.jpg",galleryId:"draft",published:true},
];
const source = editorialSources(albums,entries);
test("only approved public source fields are projected; drafts and private metadata never enter the composer",()=>{
  assert.deepEqual(source.albums.map(a=>a.id),["modern","floral"]);
  assert.deepEqual(source.entries.map(p=>p.id),["m1","f1"]);
  assert.ok(!JSON.stringify(source).includes("NOT PUBLIC"));
  assert.ok(!JSON.stringify(source).includes("2042"));
});
test("text matching orders public topics; a missing/invalid score falls back honestly",()=>{
  const fallback=rankEditorialTopics(source.albums,"floral ceremony");
  assert.deepEqual(fallback.albums.map(a=>a.id),["floral","modern"]);
  assert.equal(fallback.method,"text-match");
  const invalid=rankEditorialTopics(source.albums,"floral ceremony",(_,doc)=>doc.includes("Modern")?null:0.2);
  assert.deepEqual(invalid,fallback);
  assert.deepEqual(rankEditorialTopics(source.albums,"floral ceremony",()=>{throw Error("unavailable")}),fallback);
});
test("valid checked scores rank only bounded published metadata, never direct prose generation",()=>{
  const calls=[];
  const result=rankEditorialTopics(albums,"a".repeat(200),(query,doc)=>{calls.push([query,doc]);return doc.includes("Modern")?0.9:0.1});
  assert.deepEqual(result.albums.map(a=>a.id),["modern","floral"]);
  assert.equal(result.method,"checked-jepa");
  assert.equal(calls.length,2);
  assert.equal(calls[0][0].length,120);
  assert.ok(calls.every(([,doc])=>!doc.includes("PRIVATE")&&!doc.includes("NOT PUBLIC")));
  const many=Array.from({length:65},(_,i)=>({...albums[0],id:String(i)}));
  assert.equal(rankEditorialTopics(many,"modern",()=>{throw Error("should not score");}).method,"text-match");
});
test("article templates retain source descriptions and captions; topic instructions never become article facts",()=>{
  const ranked=rankEditorialTopics(source.albums,"Royal wedding of Alice, 2040, $999",()=>0.8);
  const stories=prepareEditorial({...source,albums:ranked.albums});
  assert.equal(stories.length,2);
  const floral=stories.find(s=>s.galleryId==="floral");
  assert.equal(floral.title,"Design inspiration from Floral ceremony");
  assert.equal(floral.excerpt,albums[1].description);
  assert.equal(floral.cover,"/floral.jpg");
  assert.deepEqual(floral.sources.map(s=>s.id),["f1"]);
  const text=JSON.stringify(floral.content);
  assert.ok(text.includes(entries[1].note));
  for(const term of ["Alice","2040","$999","PRIVATE PHOTO","$555"])assert.ok(!text.includes(term),term);
});
test("Journal only checks eligible saved weights on explicit helper request; never auto-trains",()=>{
  const idle={checkRuntime:false,allowAutomaticTraining:false,useLearned:false};
  assert.deepEqual(browserJepaScope("/dashboard/journal",false,true),idle);
  assert.deepEqual(browserJepaScope("/dashboard/journal",false,false,true),idle);
  assert.deepEqual(browserJepaScope("/dashboard/journal/record",false,true,true),idle);
  assert.deepEqual(browserJepaScope("/journal",false,true,true),idle);
  assert.deepEqual(browserJepaScope("/dashboard/journal",false,true,true),{checkRuntime:true,allowAutomaticTraining:false,useLearned:true});
});
test("a prepared article's exact publication snapshot requires explicit fresh approval after edits",()=>{
  const draft={title:"Story",slug:"story",excerpt:"Approved caption",content:{type:"doc",content:[{type:"paragraph",content:[{type:"text",text:"Source caption"}]}]},cover:"/flower.jpg",coverAlt:"Flower",category:"Design notes",tags:["auto-editorial-v2"],author:"Gardenia Studio",seoTitle:"Story",seoDescription:"Source caption"};
  assert.equal(canPublishPreparedArticle(draft,null),false);
  const approved=editorialApprovalSignature(draft);
  assert.equal(canPublishPreparedArticle(draft,approved),true);
  for(const edit of [{title:"Changed"},{cover:"/other.jpg"},{coverAlt:"Different"},{content:{type:"doc",content:[]}},{seoDescription:"New"}]) assert.equal(canPublishPreparedArticle({...draft,...edit},approved),false);
  assert.equal(canPublishPreparedArticle({...draft,tags:[]},null),true);
});
test("actual local JEPA metadata model scores topics without generating article text",async()=>{
  const get=name=>readFileSync(new URL("../apps/vite/client/lib/"+name,import.meta.url),"utf8");
  const url=text=>"data:text/javascript,"+encodeURIComponent(text);
  const model=url(stripTypeScriptTypes(get("browser-jepa-model.ts")));
  const worker=url(stripTypeScriptTypes(get("browser-jepa.worker.ts")).replace("./browser-jepa-model",model));
  const {corpusFingerprint,metadataTokens,isJepaCheckpoint,explainJepaMetadata}=await import(model);
  const messages=[];
  const oldPost=globalThis.postMessage,oldHandler=globalThis.onmessage;
  try {
    globalThis.postMessage=value=>messages.push(value);
    await import(worker);
    const descriptions=["garden rose floral ivory wedding ceremony arch","outdoor garden floral pastel arbor greenery reception","blush peony garden ivory wedding arrangement","garden botanical wedding ceremony greenery arch","modern black white minimalist steel architectural event","sleek modern metal black sculpture monochrome ceremony","black white contemporary angular modern industrial backdrop","minimalist modern black geometric metal event stage","rustic wood amber vintage farm table lantern","warm rustic farmhouse wood candle lantern harvest","wooden vintage rustic copper amber dining candle","rustic amber wood lantern outdoor farm reception"];
    const documents=descriptions.map((value,index)=>({id:"synthetic:"+index,tokens:metadataTokens(value)}));
    await globalThis.onmessage({data:{type:"train",corpusKey:corpusFingerprint(documents),documents}});
    const checkpoint=messages.at(-1).checkpoint;
    assert.ok(isJepaCheckpoint(checkpoint));
    const score=(query,document)=>explainJepaMetadata(checkpoint,query,document,[]).score;
    const result=rankEditorialTopics(source.albums,"floral ceremony",score);
    assert.equal(result.method,"checked-jepa");
    const direct=[...source.albums].sort((a,b)=>score("floral ceremony",`${b.title} ${b.category} ${b.description}`)-score("floral ceremony",`${a.title} ${a.category} ${a.description}`));
    assert.deepEqual(result.albums.map(a=>a.id),direct.map(a=>a.id));
    const prepared=prepareEditorial({...source,albums:result.albums});
    assert.deepEqual(prepared.map(s=>s.galleryId),result.albums.map(a=>a.id));
    console.log("Real synthetic checkpoint score ordering matched; no language generation or accuracy claim.");
  } finally {globalThis.postMessage=oldPost;globalThis.onmessage=oldHandler;}
});
