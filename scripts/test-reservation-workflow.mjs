import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

// Source bundle is memory-only. No browser, account, network, or provider calls.
const { outputFiles } = await build({
  stdin: { contents: "export * from './apps/vite/client/lib/reservation-workflow.ts'; export {saveQuoteRequest} from './apps/vite/client/lib/quote-requests.ts';", resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", write: false,
});
const { reservationInvoiceReadiness, appendNewPendingRentalOrder, saveQuoteRequest } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const settings={originConfirmed:true,deliveryOrigin:"Synthetic dispatch"};
const order={id:"FIXTURE-1",total:100,deposit:25,paid:5,approvedAmount:20, paymentLink:"https://buy.stripe.com/offline-fixture-not-a-real-invoice",logisticsApproved:true,status:"Pending",sample:false,date:"2099-06-01",eventDetails:{fulfillment:"delivery"}};
const ready=(patch={},config=settings,inventory=true)=>reservationInvoiceReadiness({...order,...patch},config,inventory);
test("exact cents and positive remaining minimum",()=>{
 assert.equal(ready().ready,true); assert.equal(ready().due,20);
 for (const p of [{approvedAmount:25},{approvedAmount:19.99},{approvedAmount:20.001},{approvedAmount:undefined},{paid:25,approvedAmount:0},{paid:100,approvedAmount:0},{deposit:0,paid:0,approvedAmount:0}]) assert.equal(ready(p).ready,false,JSON.stringify(p));
 assert.equal(ready({total:0.31,deposit:0.3,paid:0.2,approvedAmount:0.1}).due,0.1);
 assert.equal(ready({total:0.31,deposit:0.3,paid:0.2,approvedAmount:0.1}).ready,true);
});
test("closed, sample, invalid or stale records never offer invoice",()=>{
 for (const p of [{status:"Cancelled"},{status:"Completed"},{status:"Unknown"},{sample:true},{paid:-1},{paid:101},{total:NaN},{deposit:101},{deposit:25.001},{date:"2000-01-01"},{date:"2099-02-30"},{paymentLink:""},{paymentLink:"https://example.invalid/not-invoice"},{logisticsApproved:false},{eventDetails:undefined}]) assert.equal(ready(p).ready,false,JSON.stringify(p));
 assert.equal(ready({},settings,false).ready,false);
 assert.equal(ready({}, {originConfirmed:false,deliveryOrigin:""}).ready,false);
 assert.equal(ready({eventDetails:{fulfillment:"pickup"}},{originConfirmed:false,deliveryOrigin:""}).ready,true);
});
test("checkout insert never replaces paid/progressed or case-variant reference",()=>{
 const initial={...order,paid:0};
 const old={...order,status:"Confirmed",paid:25};
 const next=appendNewPendingRentalOrder([],initial);
 assert.deepEqual(next,[initial]);
 for (const existing of [[old],[{...old,id:"fixture-1"}],[initial]]) assert.throws(()=>appendNewPendingRentalOrder(existing,initial),/reference already exists/);
 assert.equal(old.paid,25); assert.equal(old.status,"Confirmed");
 assert.throws(()=>appendNewPendingRentalOrder([],{...initial,paid:1}),/starts pending/);
});
const key="gardenia-quote-requests-v1";
const request={id:"FIXTURE-1",orderId:"FIXTURE-1",source:"Rentals",name:"Synthetic",email:"sample@example.invalid",phone:"",date:"2099-06-01",flexibleDate:false,venue:"Fixture",occasion:"Test",guests:"2",budget:"",fulfillment:"Pickup requested",services:[],vision:"",inspiration:"",items:[],message:"Synthetic"};
const reset=()=>{
 const records=new Map();
 Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)}});
 Object.defineProperty(globalThis,"window",{configurable:true,value:new EventTarget()});
 return records;
};
test("duplicate quote reference does not replace existing request or invoke paired order write",()=>{
 const store=reset(); let count=0;
 saveQuoteRequest(request,()=>count++);
 const before=store.get(key);
 assert.throws(()=>saveQuoteRequest({...request,name:"Changed"},()=>count++),/reference already exists/);
 assert.throws(()=>saveQuoteRequest({...request,id:"fixture-1"},()=>count++),/reference already exists/);
 assert.equal(count,1);assert.equal(store.get(key),before);
});
test("order collision rejects and restores prior quote bytes, permits clean retry",()=>{
 const store=reset(); saveQuoteRequest({...request,id:"other",orderId:"other"});
 const before=store.get(key);
 assert.throws(()=>saveQuoteRequest(request,()=>appendNewPendingRentalOrder([order],{...order,paid:0})),/reference already exists/);
 assert.equal(store.get(key),before);
 let inserted=[];saveQuoteRequest(request,()=>{inserted=appendNewPendingRentalOrder(inserted,{...order,paid:0});});
 assert.equal(inserted.length,1);assert.equal(JSON.parse(store.get(key)).length,2);
});
