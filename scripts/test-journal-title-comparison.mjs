import test from "node:test";
import assert from "node:assert/strict";
import { prepareTitleComparison, titleComparisonError } from "../apps/vite/client/lib/journal-title-comparison.ts";
import { postSnapshot } from "../apps/vite/client/lib/journal-types.ts";
const published = { title:"Published Garden",slug:"garden",excerpt:"Published excerpt",content:{type:"doc",content:[{type:"paragraph"}]},cover:"",coverAlt:"",category:"Design notes",tags:["garden"],author:"Gardenia Studio",seoTitle:"",seoDescription:"" };
const original = { ...published,title:"Current draft",id:"synthetic-story",status:"published",createdAt:"2026-01-01T00:00:00.000Z",updatedAt:"2026-01-02T00:00:00.000Z",publishedAt:"2026-01-01T00:00:00.000Z",scheduledAt:"",published,scheduledContent:null,revisions:[] };
const apply=(post=original,open="Current draft",candidate="Proposed title")=>prepareTitleComparison(post,open,candidate,"2026-01-03T00:00:00.000Z","synthetic-revision",postSnapshot);
test("blank, duplicate and oversized proposals are rejected",()=>{
  for(const title of [""," ","Current draft"," Current draft ","a".repeat(181)]){assert.ok(titleComparisonError(original.title,title));assert.equal(apply(original,original.title,title),null);}
});
test("approval changes the draft title and stores the exact original snapshot only",()=>{
  const next=apply(original,original.title," Proposed title ");
  assert.equal(next.title,"Proposed title");
  assert.deepEqual(next.revisions[0].snapshot,postSnapshot(original));
  assert.equal(next.revisions[0].label,"Before title comparison");
  assert.equal(next.slug,original.slug);
  assert.equal(next.content,original.content);
  assert.equal(next.published,original.published);
  assert.equal(next.status,original.status);
  assert.deepEqual(original.revisions,[]);
  assert.equal(original.title,"Current draft");
});
test("scheduled and draft state remain unchanged by proposal",()=>{
  for(const status of ["scheduled","draft"]){const current={...original,status,scheduledAt:"2027-01-01T00:00:00.000Z",scheduledContent:published};const result=apply(current);assert.equal(result.status,status);assert.equal(result.scheduledAt,current.scheduledAt);assert.equal(result.scheduledContent,published);}
});
test("stale original or trashed record cannot be approved",()=>{
  assert.equal(apply({...original,title:"Peer change"}),null);
  assert.equal(apply({...original,status:"trash"}),null);
});
test("existing revision history remains bounded; the original is most recent",()=>{
  const revisions=Array.from({length:12},(_,i)=>({id:String(i),date:"2026-01-01",label:"Earlier",snapshot:published}));
  const next=apply({...original,revisions});
  assert.equal(next.revisions.length,12);
  assert.equal(next.revisions[0].snapshot.title,"Current draft");
  assert.deepEqual(next.revisions.slice(1),revisions.slice(0,11));
});
