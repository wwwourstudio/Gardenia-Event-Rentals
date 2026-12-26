import test from "node:test";
import assert from "node:assert/strict";
import {createOwnerPersistence} from "../apps/vite/client/lib/owner-persistence-scope.mjs";
import {openOfflineOwnerWorkspace} from "../apps/vite/client/lib/offline-owner-workspace.mjs";

const stage={verified:true, deploymentId:"staging", projectId:"demo-gardenia-stage", databaseId:"(default)", ownerUid:"synthetic_owner", sessionEpoch:"session_1"};
const inventory={id:"SYN_1",label:"Synthetic chair",quantity:20};
const quote={id:"SYN_Q1",productId:"SYN_1",quantity:2};
const initial={version:0,inventory:[],quotes:[],pending:[]};
function fixture(){
  const data=new Map([["gardenia-products-v1","legacy inventory"],["gardenia-quote-requests-v1","legacy quote"],["gardenia-cloud-outbox-v1","legacy pending"]]);
  let scope=stage,fail=false,writes=0;
  const storage={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:key=>data.get(key)??null,setItem(key,value){if(fail)throw new Error("synthetic quota exceeded");writes++;data.set(key,value);}};
  return {data,storage,open:()=>openOfflineOwnerWorkspace(createOwnerPersistence({storage,currentScope:()=>scope})),switchTo(next){scope=next},fail(){fail=true},writes:()=>writes};
}
const receipt=entry=>({synthetic:true,...entry});
test("one scoped write atomically saves inventory, related quote, and exact queue entries",()=>{
  const f=fixture(),a=f.open(),before=[...f.data];
  assert.deepEqual(a.snapshot(),initial);
  const saved=a.save({expectedVersion:0,inventory:[inventory],quotes:[quote]});
  assert.equal(saved.version,1);assert.equal(saved.inventory[0].value.quantity,20);
  assert.equal(saved.quotes[0].value.productId,inventory.id);assert.equal(saved.pending.length,2);
  assert.equal(f.writes(),1);assert.deepEqual([...f.data].slice(0,before.length),before);
  assert.deepEqual(f.open().snapshot(),saved);
});
test("orphan quotes, malformed records, duplicates and stale editor versions never partially commit",()=>{
  const f=fixture(),a=f.open();
  for(const patch of [{quotes:[quote]},{inventory:[inventory,inventory]},{inventory:[{...inventory,quantity:-1}]},{inventory:[{...inventory,customer:"forbidden"}]},{inventory:[inventory],quotes:[{...quote,quantity:0}]}]) {
    assert.throws(()=>a.save({expectedVersion:0,...patch}));assert.deepEqual(a.snapshot(),initial);
  }
  a.save({expectedVersion:0,inventory:[inventory],quotes:[quote]});
  assert.throws(()=>f.open().save({expectedVersion:0,inventory:[inventory]}),/Workspace changed/);
  assert.equal(f.writes(),1);
});
test("late acknowledgement cannot clear newer pending revision; duplicate is harmless",()=>{
  const f=fixture(),a=f.open(),first=a.save({expectedVersion:0,inventory:[inventory],quotes:[quote]});
  const old=receipt(first.pending.find(p=>p.kind==="inventory"));
  const second=a.save({expectedVersion:1,inventory:[{...inventory,quantity:21}]});
  assert.equal(a.acknowledgeSynthetic(old).acknowledged,false);
  assert.deepEqual(a.snapshot(),second);
  const current=receipt(second.pending.find(p=>p.kind==="inventory"));
  const ack=a.acknowledgeSynthetic(current);
  assert.equal(ack.acknowledged,true);assert.equal(ack.state.version,3);assert.equal(ack.state.inventory[0].value.quantity,21);
  assert.equal(ack.state.pending.length,1);assert.equal(ack.state.pending[0].kind,"quote");
  assert.equal(a.acknowledgeSynthetic(current).acknowledged,false);
});
test("distinct project, database, owner and deployment cannot see or acknowledge staged work",()=>{
  const f=fixture(),a=f.open();const first=a.save({expectedVersion:0,inventory:[inventory],quotes:[quote]});
  for(const diff of [{deploymentId:"client"},{projectId:"demo-gardenia-client"},{databaseId:"client-db"},{ownerUid:"synthetic_other"}]){
    f.switchTo({...stage,...diff,sessionEpoch:"session_2"});const b=f.open();
    assert.deepEqual(b.snapshot(),initial);
    const target=b.save({expectedVersion:0,inventory:[inventory],quotes:[quote]});
    assert.equal(b.acknowledgeSynthetic(receipt(first.pending[0])).acknowledged,false);
    assert.deepEqual(b.snapshot(),target);
    assert.throws(()=>a.snapshot(),/scope changed|revoked/);
    assert.throws(()=>a.acknowledgeSynthetic(receipt(first.pending[0])),/scope changed|revoked/);
  }
  f.switchTo({...stage,sessionEpoch:"session_3"});
  assert.deepEqual(f.open().snapshot(),first);
  assert.throws(()=>a.save({expectedVersion:1,inventory:[inventory]}),/revoked/);
});
test("signed-out session is rejected and new authenticated epoch can reopen unchanged work",()=>{
  const f=fixture(),a=f.open(),saved=a.save({expectedVersion:0,inventory:[inventory],quotes:[quote]});
  f.switchTo(null);assert.throws(()=>a.snapshot(),/identity required/);assert.throws(()=>f.open(),/identity required/);
  f.switchTo({...stage,sessionEpoch:"session_2"});assert.deepEqual(f.open().snapshot(),saved);
  assert.throws(()=>a.acknowledgeSynthetic(receipt(saved.pending[0])),/revoked/);
});
test("failed transaction write preserves all records and pending work",()=>{
  const f=fixture(),a=f.open(),saved=a.save({expectedVersion:0,inventory:[inventory],quotes:[quote]});
  f.fail();assert.throws(()=>a.save({expectedVersion:1,inventory:[{...inventory,quantity:7}]}),/quota/);
  assert.throws(()=>a.acknowledgeSynthetic(receipt(saved.pending[0])),/quota/);
  assert.deepEqual(a.snapshot(),saved);
});
test("malformed durable payload is retained; no reset or legacy fallback",()=>{
  const f=fixture(),a=f.open();a.save({expectedVersion:0,inventory:[inventory]});
  const key=[...f.data.keys()].find(k=>k.includes("offlineInventoryQuoteWorkspace"));f.data.set(key,"bad payload");
  assert.throws(()=>a.snapshot(),/retain it/);
  assert.throws(()=>a.save({expectedVersion:0,inventory:[inventory]}),/retain it/);
  assert.equal(f.data.get(key),"bad payload");
});
test("acknowledgement needs exact explicitly synthetic receipt",()=>{
  const f=fixture(),a=f.open(),saved=a.save({expectedVersion:0,inventory:[inventory]});
  for(const fake of [{...saved.pending[0]}, {...receipt(saved.pending[0]),synthetic:false}, {...receipt(saved.pending[0]),revision:-1}]){
    assert.throws(()=>a.acknowledgeSynthetic(fake),/Exact synthetic receipt/);
    assert.deepEqual(a.snapshot(),saved);
  }
});
