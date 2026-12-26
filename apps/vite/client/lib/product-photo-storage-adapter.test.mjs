import test from "node:test";
import assert from "node:assert/strict";
import {createSyntheticProductPhotoAdapter} from "./product-photo-storage-adapter.mjs";
const scopeFor=(project="demo-photo-stage",uid="owner_1",epoch="session_1")=>({deploymentId:"stage",databaseId:"(default)",sessionEpoch:epoch,qualifiedOwnerRole:true,session:{uid,projectId:project,bucket:project+".firebasestorage.app",emailVerified:true},verifiedProject:{projectId:project,bucket:project+".firebasestorage.app",ownerId:uid,qualified:true}});
// These are intentionally synthetic signature fixtures, not actual decoded photographs.
const original={bytes:new Uint8Array([255,216,255,0,10,255,217]),contentType:"image/jpeg",role:"original"};
const originalSha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",original.bytes)),b=>b.toString(16).padStart(2,"0")).join("");
const copy={bytes:new Uint8Array([137,80,78,71,13,10,26,10,77]),contentType:"image/png",role:"catalog-copy",originalSha256:originalSha};
const input={productId:"SYN_1",expectedProductVersion:"v1",photos:[copy,original]};
function fixture(){
  let scope=scopeFor(),version="v1",failRead=false,failCommit=false,changeScope=false,created=0;
  const objects=new Map(),metadata=[],calls=[];
  const provider={kind:"synthetic",
    async readProductVersion(){calls.push("version");return version},
    async createPrivateIfAbsent(ctx,intent,bytes){calls.push("create:"+intent.role);assert.equal(ctx.session.uid,intent.ownerId);assert.equal(ctx.session.bucket,intent.bucket);assert.equal(intent.private,true);assert.ok(!intent.path.includes("http"));
      if(objects.has(intent.path))return {status:"exists",generation:objects.get(intent.path).generation};
      const generation="gen_"+(++created);objects.set(intent.path,{...intent,generation,bytes:new Uint8Array(bytes)});if(changeScope)scope=scopeFor("demo-photo-other","owner_2","session_2");return {status:"created",generation};
    },
    async readPrivateObject(ctx,path){calls.push("read");const object=objects.get(path);assert.equal(ctx.session.uid,object.ownerId);return failRead?{...object,bytes:new Uint8Array([...object.bytes.slice(0,3),object.bytes[3]^1,...object.bytes.slice(4)])}:structuredClone(object)},
    async commitProductManifest(ctx,request){calls.push("commit");if(failCommit||request.expectedProductVersion!==version)return {status:"conflict"};assert.ok(request.photos.every(photo=>objects.has(photo.path)&&photo.private===true));metadata.push(structuredClone(request));version="v2";return {status:"committed",version}},
  };
  const open=()=>createSyntheticProductPhotoAdapter({currentOwner:()=>scope,provider});
  return {open,provider,objects,metadata,calls,setVersion(v){version=v},switchTo(v){scope=v},failRead(){failRead=true},failCommit(){failCommit=true},resumeCommit(){failCommit=false},changeScope(){changeScope=true}};
}
const approve=async(adapter,value=input)=>({confirmed:true,snapshot:(await adapter.prepare(value)).snapshot});
test("actual hashed bytes, original first, private immutable readback before metadata",async()=>{
 const f=fixture(),a=f.open(),approval=await approve(a);assert.equal(f.calls.length,0);
 const result=await a.save(input,approval);assert.equal(result.status,"synthetic-committed");assert.equal(result.publication,"not-published");assert.equal(result.version,"v2");
 assert.deepEqual(f.calls,["version","create:original","read","create:catalog-copy","read","commit"]);
 assert.equal(result.photos[0].sha256,originalSha);assert.equal(result.photos[1].originalSha256,originalSha);
 assert.ok(result.photos.every(p=>p.ownerId==="owner_1"&&p.path.startsWith("owners/owner_1/products/SYN_1/photos/")&&!p.path.includes("http")));
 assert.equal(f.objects.size,2);assert.equal(f.metadata.length,1);
});
test("missing approval or changed bytes/version rejects before provider calls",async()=>{
 const f=fixture(),a=f.open(),approval=await approve(a);
 await assert.rejects(a.save(input,null),/approval/);
 await assert.rejects(a.save({...input,expectedProductVersion:"v3"},approval),/approval/);
 const changed={...original,bytes:new Uint8Array([255,216,255,1,10,255,217])};
 await assert.rejects(a.save({...input,photos:[changed]},approval),/approval/);
 assert.equal(f.calls.length,0);assert.equal(f.objects.size,0);
});
test("invalid signatures, declared type, bytes, size or derivative provenance fail before provider",async()=>{
 const f=fixture(),a=f.open();
 for(const photo of [{...original,contentType:"image/png"},{...original,bytes:"data:image/jpeg;base64,a"},{...original,bytes:new Uint8Array(0)},{...original,bytes:new Uint8Array(8*1024*1024+1)},copy]){
  await assert.rejects(a.prepare({...input,photos:[photo]}));
 }
 assert.equal(f.calls.length,0);
});
test("no real provider and unqualified ownership are admitted",()=>{
 const f=fixture();
 assert.throws(()=>createSyntheticProductPhotoAdapter({currentOwner:()=>scopeFor(),provider:{...f.provider,kind:"firebase"}}),/Synthetic provider/);
 for(const scope of [null,{...scopeFor(),qualifiedOwnerRole:false},{...scopeFor(),session:{...scopeFor().session,uid:"other"}},{...scopeFor(),session:{...scopeFor().session,emailVerified:false}}]){
  f.switchTo(scope);assert.throws(()=>f.open(),/Qualified owner/);
 }
 assert.equal(f.calls.length,0);
});
test("approval bound to exact owner project database/deployment and session epoch",async()=>{
 const f=fixture(),a=f.open(),approval=await approve(a);
 for(const context of [scopeFor("demo-photo-other"),scopeFor("demo-photo-stage","other"),{...scopeFor(),databaseId:"other-db"},{...scopeFor(),deploymentId:"client"},scopeFor("demo-photo-stage","owner_1","session_2")]){
  f.switchTo(context);await assert.rejects(f.open().save(input,approval),/approval/);await assert.rejects(a.save(input,approval),/scope changed|revoked/);
 }
 assert.equal(f.calls.length,0);
});
test("stale product version blocks all upload",async()=>{
 const f=fixture(),a=f.open(),approval=await approve(a);f.setVersion("v2");
 await assert.rejects(a.save(input,approval),/Product version changed/);
 assert.deepEqual(f.calls,["version"]);assert.equal(f.objects.size,0);
});
test("failed readback leaves immutable original and no product metadata",async()=>{
 const f=fixture(),a=f.open(),approval=await approve(a);f.failRead();
 await assert.rejects(a.save(input,approval),/reconciliation/);
 assert.equal(f.objects.size,1);assert.equal(f.metadata.length,0);assert.ok(!f.calls.includes("commit"));
});
test("metadata CAS conflict preserves uploads; no deletion or public exposure",async()=>{
 const f=fixture(),a=f.open(),approval=await approve(a);f.failCommit();
 await assert.rejects(a.save(input,approval),/reconciliation/);
 assert.equal(f.objects.size,2);assert.equal(f.metadata.length,0);
 assert.ok([...f.objects.values()].every(item=>item.private===true));
});
test("scope switch after first create stops all further provider work",async()=>{
 const f=fixture(),a=f.open(),approval=await approve(a);f.changeScope();
 await assert.rejects(a.save(input,approval),/reconciliation/);
 assert.deepEqual(f.calls,["version","create:original"]);assert.equal(f.objects.size,1);assert.equal(f.metadata.length,0);
 await assert.rejects(a.prepare(input),/revoked/);
});
test("retry of immutable existing objects verifies same generation before metadata commit",async()=>{
 const f=fixture(),a=f.open(),approval=await approve(a);
 f.failCommit();await assert.rejects(a.save(input,approval),/reconciliation/);const before=Array.from(f.objects.values()).map(o=>o.generation);
 f.resumeCommit();const later=await a.save(input,approval);
 assert.deepEqual(later.photos.map(p=>p.generation),before);assert.equal(f.objects.size,2);
});
