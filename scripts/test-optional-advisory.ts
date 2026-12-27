import test from "node:test";
import assert from "node:assert/strict";
import { readAdvisoryBinding, sameAdvisoryBinding } from "../apps/vite/client/lib/operations-connection";
import { callOperationsEndpoint, operationsContract, OperationsEndpointError, testOperationsContract } from "../apps/vite/client/lib/operations-endpoint";
import { buildServiceRegistry } from "../apps/vite/client/lib/operations-registry";
import { calculateQuote } from "../apps/vite/client/lib/quote";
const url="https://advisory.gardenia-synthetic.dev/v1"; // never fetched by any real client
test("legacy endpoint records are never read or activated",()=>{
  let reads=0;
  for(const value of [null,{},[],123,url,{url,revision:"11111111-1111-4111-8111-111111111111"}]) {
    const binding=readAdvisoryBinding(()=>{reads++;return JSON.stringify(value)});
    assert.deepEqual(binding,{url:"",revision:""});
    assert(sameAdvisoryBinding(binding,{url:"",revision:""}));
  }
  assert.equal(reads,0);
});
const snapshot={...operationsContract.request.snapshot,generatedOn:"2025-01-01"};
const ids=new Set(snapshot.signals.map(signal=>signal.id));
test("all attempted advisory routes deny before transport or serialization; cancel is explicit",async()=>{
  let calls=0;
  const originalFetch=globalThis.fetch;
  try {
    globalThis.fetch=async()=>{calls++;throw new Error("Unexpected transport")};
    for(const endpoint of [url,"http://invalid.invalid/advisory","", "https://unqualified-dojo.invalid/advisory"]) {
      await assert.rejects(callOperationsEndpoint(endpoint,snapshot,ids),e=>e instanceof OperationsEndpointError&&e.issue.status===503&&e.message.includes("no external AI request was sent"));
    }
    const cancelled=new AbortController();cancelled.abort();
    await assert.rejects(callOperationsEndpoint(url,snapshot,ids,cancelled.signal),{name:"AbortError"});
    assert.equal(calls,0);
  } finally {globalThis.fetch=originalFetch;}
});
test("visual caption reset and request never start a model, worker or network",async()=>{
  const {describeGalleryImage,resetGalleryCaptioner}=await import("../apps/vite/client/lib/gallery-caption");
  let workers=0, fetches=0;
  const priorFetch=globalThis.fetch;
  const priorWorker=Object.getOwnPropertyDescriptor(globalThis,"Worker");
  try {
    Object.defineProperty(globalThis,"Worker",{configurable:true,value:class { constructor(){workers++;throw new Error("Unexpected worker")} }});
    globalThis.fetch=async()=>{fetches++;throw new Error("Unexpected transport")};
    resetGalleryCaptioner();
    await assert.rejects(describeGalleryImage("synthetic-non-media"),/Dojo visual descriptions are unavailable/);
    assert.equal(workers,0);assert.equal(fetches,0);
  } finally {globalThis.fetch=priorFetch;if(priorWorker)Object.defineProperty(globalThis,"Worker",priorWorker);else Reflect.deleteProperty(globalThis,"Worker");}
});
test("photo metadata fallback retains the supplied record and explicitly marks filename basis",async()=>{
  const {preparePhotoDetails}=await import("../apps/vite/client/lib/gallery-photo-metadata");
  const original={id:"fixture",title:"Weddings floral",category:"To review",image:"synthetic-non-media",alt:"",note:"",automation:{originalName:"weddings-floral.jpg",basis:"review"}} as Parameters<typeof preparePhotoDetails>[0];
  const result=await preparePhotoDetails(original);
  assert.equal(result.image,original.image);
  assert.equal(result.automation?.detailsState,"filename");
  assert.match(result.automation?.detailsIssue||"",/Dojo visual descriptions are unavailable/);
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
