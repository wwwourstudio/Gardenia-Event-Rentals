import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const source = name => readFileSync(new URL("../apps/vite/client/lib/"+name, import.meta.url), "utf8");
const url = text => "data:text/javascript,"+encodeURIComponent(stripTypeScriptTypes(text));
const hintsUrl = url(source("public-photo-size-hints.ts"));
const { publicPhotoSizeHints } = await import(hintsUrl);
const { admitWarmPhoto, warmAdmittedPhoto, MAX_WARM_ATTEMPTS, MAX_WARM_BYTES } = await import(url(source("photo-prefetch-policy.ts").replace("./public-photo-size-hints",hintsUrl)));

const file = Object.keys(publicPhotoSizeHints)[0], size = publicPhotoSizeHints[file];
const env = {origin:"https://gardenia.invalid",baseUrl:"/preview/test/",visible:true,online:true};
const candidate = {src:"/preview/test/mercury-attachments/"+file,approvedPublic:true};
const expected = new URL(candidate.src,env.origin).href;
test("only publicly assigned measured first-party preview assets enter policy", () => {
  assert.deepEqual(admitWarmPhoto(candidate,env), {url:expected,sizeHint:size});
  assert.ok(MAX_WARM_ATTEMPTS===2 && MAX_WARM_BYTES===384*1024);
  for(const patch of [{approvedPublic:false},{src:"blob:private"},{src:"data:image/jpeg;base64,private"},{src:"https://third.invalid"+candidate.src},{src:candidate.src+"?private=1"},{src:candidate.src+"#part"},{src:"/private/"+file},{src:"/mercury-attachments/"+file},{src:"/preview/test/mercury-attachments/unmeasured.jpg"},{src:"https://name:password@gardenia.invalid"+candidate.src}]) assert.equal(admitWarmPhoto({...candidate,...patch},env),null);
});
test("visibility, offline, data-saving, slow links and low-memory stop warm request", () => {
  for(const patch of [{online:false},{visible:false},{saveData:true},{effectiveType:"slow-2g"},{effectiveType:"2g"},{effectiveType:"3g"},{deviceMemory:2}]) assert.equal(admitWarmPhoto(candidate,{...env,...patch}),null);
});
test("warmed bytes are drained without cookies, redirects, referer or private input", async () => {
  const photo=admitWarmPhoto(candidate,env);
  let calls=0;
  const ok=await warmAdmittedPhoto(photo,new AbortController().signal,async (target,init)=>{
    calls++;assert.equal(target,expected);assert.equal(init.credentials,"omit");assert.equal(init.redirect,"error");assert.equal(init.mode,"same-origin");assert.equal(init.referrerPolicy,"no-referrer");assert.equal(init.cache,"default");
    return new Response(new Uint8Array(size),{headers:{"content-type":"image/jpeg","content-length":String(size)}});
  });
  assert.equal(ok,true);assert.equal(calls,1);
});
test("forged, cancelled, wrong mime, unknown or oversize bodies do not warm", async () => {
  let calls=0;
  const reject=async()=>{calls++;throw Error("unexpected fetch")};
  assert.equal(await warmAdmittedPhoto({url:expected,sizeHint:size},new AbortController().signal,reject),false);
  const abort=new AbortController();abort.abort();
  assert.equal(await warmAdmittedPhoto(admitWarmPhoto(candidate,env),abort.signal,reject),false);
  assert.equal(calls,0);
  const request=photo=>warmAdmittedPhoto(admitWarmPhoto(candidate,env),new AbortController().signal,async()=>photo);
  assert.equal(await request(new Response(new Uint8Array(size),{headers:{"content-type":"text/html"}})),false);
  assert.equal(await request(new Response(new Uint8Array(size+1),{headers:{"content-type":"image/jpeg","content-length":String(size+1)}})),false);
  assert.equal(await request(new Response(new Uint8Array(size-1),{headers:{"content-type":"image/jpeg"}})),false);
  let cancelled=false;
  const stream=new ReadableStream({start(controller){controller.enqueue(new Uint8Array(size+1));},cancel(){cancelled=true}});
  assert.equal(await request(new Response(stream,{headers:{"content-type":"image/jpeg"}})),false);assert.equal(cancelled,true);
});
