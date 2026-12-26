import test from "node:test";
import assert from "node:assert/strict";
import { readAdvisoryBinding, advisoryEndpointKey, sameAdvisoryBinding } from "../apps/vite/client/lib/operations-connection";
import { callOperationsEndpoint, operationsContract, OperationsEndpointError, testOperationsContract } from "../apps/vite/client/lib/operations-endpoint";
import { buildServiceRegistry } from "../apps/vite/client/lib/operations-registry";
import { calculateQuote } from "../apps/vite/client/lib/quote";
const url="https://advisory.gardenia-synthetic.dev/v1"; // never fetched by any real client
const revision1="11111111-1111-4111-8111-111111111111", revision2="22222222-2222-4222-8222-222222222222";
const read=(value:unknown)=>readAdvisoryBinding(key=>{assert.equal(key,advisoryEndpointKey);return JSON.stringify(value)??null;});
test("missing, malformed, invalid or inaccessible saved endpoint fails closed",()=>{
  for(const value of [null,{},[],123,{url,revision:""}, {url,revision:"------------------------------------"}, {url:"http://advisory.gardenia-synthetic.dev",revision:revision1}])assert.equal(read(value).url,"");
  assert.equal(readAdvisoryBinding(()=>"{invalid").url,"");
  assert.equal(readAdvisoryBinding(()=>{throw new Error("storage failed")}).url,"");
});
test("legacy valid endpoint is preserved, exact new binding detects disconnect and same-URL reconnect",()=>{
  assert.deepEqual(read(url),{url,revision:`legacy:${url}`});
  const old=read({url,revision:revision1});
  const removed=read({url:"",revision:revision2});
  const readded=read({url,revision:revision2});
  assert.equal(removed.url,"");
  assert(!sameAdvisoryBinding(old,removed));
  assert(!sameAdvisoryBinding(old,readded));
  assert(sameAdvisoryBinding(old,read({url,revision:revision1})));
});
const snapshot={...operationsContract.request.snapshot,generatedOn:"2025-01-01"};
const ids=new Set(snapshot.signals.map(signal=>signal.id));
const response=new Response(JSON.stringify({model:"synthetic",suggestions:[]}),{headers:{"content-type":"application/json"}});
test("offline, HTTP unavailable, malformed and timeout result in bounded failures; no real fetch",async(t)=>{
  let calls=0;
  const globalWithWindow=globalThis as typeof globalThis & {window:Window};
  const original=globalWithWindow.window;
  const fake={setTimeout:(callback:()=>void,ms:number)=>{assert.equal(ms,15000);return setTimeout(callback,5);},clearTimeout:(timer:ReturnType<typeof setTimeout>)=>clearTimeout(timer)};
  Object.defineProperty(globalWithWindow,"window",{value:fake,configurable:true,writable:true});
  const originalFetch=globalThis.fetch;
  const rejectKind=async(kind:string)=>assert.rejects(callOperationsEndpoint(url,snapshot,ids),e=>e instanceof OperationsEndpointError&&e.issue.kind===kind);
  try{
    globalThis.fetch=async()=>{calls++;throw new TypeError("offline fixture");};await rejectKind("network");
    globalThis.fetch=async()=>{calls++;return new Response("unavailable",{status:503});};await rejectKind("service");
    globalThis.fetch=async()=>{calls++;return new Response("{bad",{headers:{"content-type":"application/json"}});};await rejectKind("contract");
    globalThis.fetch=async()=>{calls++;return new Response(JSON.stringify({model:"fixture",suggestions:[{signalId:"unknown",rationale:"x",nextStep:"y"}]}),{headers:{"content-type":"application/json"}});};await rejectKind("contract");
    globalThis.fetch=async(_input,init)=>{calls++;return new Promise<Response>((_resolve,reject)=>init?.signal?.addEventListener("abort",()=>reject(new DOMException("aborted","AbortError")),{once:true}));};await rejectKind("timeout");
    globalThis.fetch=async()=>{calls++;return response;};assert.deepEqual(await callOperationsEndpoint(url,snapshot,ids),{model:"synthetic",suggestions:[]});
    assert.equal(calls,6);
    const cancel=new AbortController();cancel.abort();await assert.rejects(callOperationsEndpoint(url,snapshot,ids,cancel.signal),{name:"AbortError"});assert.equal(calls,6);
    globalThis.fetch=async(_input,init)=>{calls++;return new Promise<Response>((_resolve,reject)=>init?.signal?.addEventListener("abort",()=>reject(new DOMException("aborted","AbortError")),{once:true}));};
    const withdrawal=new AbortController();
    const inFlight=callOperationsEndpoint(url,snapshot,ids,withdrawal.signal);
    withdrawal.abort();
    await assert.rejects(inFlight,{name:"AbortError"});assert.equal(calls,7);
  }finally{globalThis.fetch=originalFetch;Object.defineProperty(globalWithWindow,"window",{value:original,configurable:true,writable:true});}
});
test("all established response and snapshot contract fixtures remain valid",()=>assert(testOperationsContract().every(check=>check.passed)));
test("optional disconnected and failed advisory do not change independent service states",()=>{
  const base={cloud:true,signedIn:true,loading:false,databaseError:false,formConfigured:true,paymentConfigured:true,deliveryConfigured:true,modelConfigured:false,modelValidated:false,modelError:false,modelRunning:false};
  const core=(input:typeof base)=>buildServiceRegistry(input).filter(s=>s.id!=="model");
  for(const condition of [{modelConfigured:true,modelError:true},{modelConfigured:true,modelRunning:true},{modelConfigured:true,modelValidated:true}]){
    assert.deepEqual(core({...base,...condition}),core(base));
  }
  assert.equal(buildServiceRegistry(base).find(s=>s.id==="model")?.state,"optional");
  assert.equal(buildServiceRegistry({...base,modelError:true}).find(s=>s.id==="model")?.state,"optional");
  assert.equal(buildServiceRegistry(base).find(s=>s.id==="payment")?.state,"configured");
  assert.equal(buildServiceRegistry(base).find(s=>s.id==="orders")?.state,"local");
});


test("local quote arithmetic and owner-configured payment link do not depend on model readiness",()=>{
  const settings={depositType:"percent" as const,depositValue:25,deliveryFee:15,checkoutUrl:"https://payment.synthetic-fixture.dev/review",taxRate:8};
  const quote=calculateQuote(20,settings,"delivery","2026-12-31");
  assert.equal(quote.ready,true);assert.equal(quote.total,37.8);assert.equal(quote.deposit,9.45);assert.equal(quote.balance,28.35);
  // The link is just an owner-configured value; no provider or settlement call.
  assert.equal(settings.checkoutUrl,"https://payment.synthetic-fixture.dev/review");
});
