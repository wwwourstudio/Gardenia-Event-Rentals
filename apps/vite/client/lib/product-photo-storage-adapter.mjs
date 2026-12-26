import { planProductPhotoStorage } from "./product-photo-storage-preflight.mjs";

/**
 * Executable synthetic adapter contract, NOT a connected Firebase adapter.
 * No SDK, network, credentials, browser persistence or product UI access.
 * Only an explicitly synthetic provider may be supplied. Production requires
 * independent Auth/owner role, Storage rules, transactional metadata CAS,
 * emulator verification and actual reviewed provider integration.
 */
const maxBytes = 8*1024*1024;
const id = x => typeof x === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(x);
const database = x => x === "(default)" || id(x);
function scopeKey(scope) {
  if (!scope || !id(scope.deploymentId) || !database(scope.databaseId) || !id(scope.sessionEpoch)
    || !scope.session || !scope.verifiedProject || scope.qualifiedOwnerRole !== true
    || scope.session.emailVerified !== true || scope.session.uid !== scope.verifiedProject.ownerId
    || scope.session.projectId !== scope.verifiedProject.projectId || scope.session.bucket !== scope.verifiedProject.bucket
    || scope.verifiedProject.qualified !== true) throw new Error("Qualified owner storage context required.");
  return JSON.stringify([scope.deploymentId,scope.databaseId,scope.sessionEpoch,scope.session.projectId,scope.session.bucket,scope.session.uid]);
}
function matchesSignature(bytes,mime) {
  // File signature/size checks only; full image decoding and sanitization
  // remain separately required before any production publication.
  if(mime==="image/jpeg") return bytes.length>=4 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255 && bytes[bytes.length-2]===255 && bytes[bytes.length-1]===217;
  if(mime==="image/png") return bytes.length>=8 && [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
  return mime==="image/webp" && bytes.length>=12 && [82,73,70,70].every((v,i)=>bytes[i]===v) && [87,69,66,80].every((v,i)=>bytes[8+i]===v);
}
async function digest(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
}
const redact = () => new Error("Synthetic photo transaction stopped; preserve all created objects for owner-scoped reconciliation.");

export function createSyntheticProductPhotoAdapter({currentOwner,provider}={}) {
  if(typeof currentOwner!=="function" || provider?.kind!=="synthetic" || !["readProductVersion","createPrivateIfAbsent","readPrivateObject","commitProductManifest"].every(name=>typeof provider[name]==="function")) throw new Error("Synthetic provider contract required; no Firebase connection is installed.");
  const initial = currentOwner();
  const key = scopeKey(initial);
  const scope = {deploymentId:initial.deploymentId,databaseId:initial.databaseId,sessionEpoch:initial.sessionEpoch,qualifiedOwnerRole:true, session:{uid:initial.session.uid,projectId:initial.session.projectId,bucket:initial.session.bucket,emailVerified:true}, verifiedProject:{projectId:initial.verifiedProject.projectId,bucket:initial.verifiedProject.bucket,ownerId:initial.verifiedProject.ownerId,qualified:true}}; // copy only explicit synthetic identity fields
  let revoked = false;
  function checkScope() {
    if(revoked) throw new Error("Photo adapter scope revoked.");
    try { if(scopeKey(currentOwner())!==key) throw new Error("Photo adapter scope changed."); }
    catch(error){ revoked=true; throw error; }
  }
  async function step(work) {
    checkScope();
    const result=await work();
    checkScope();
    return result;
  }
  async function prepare({productId,expectedProductVersion,photos}={}) {
    checkScope();
    if(!Array.isArray(photos)||photos.length<1||photos.length>4) throw new Error("Select one to four synthetic photos.");
    // Copy all bytes and metadata before the first await; callers cannot
    // mutate the approved input during hashing or create/readback stages.
    const copied=photos.map(photo=>{
      if(!photo || !(photo.bytes instanceof Uint8Array) || !photo.bytes.byteLength || photo.bytes.byteLength>maxBytes
        || !matchesSignature(photo.bytes,photo.contentType)) throw new Error("Invalid photo bytes, size or file signature.");
      return {bytes:new Uint8Array(photo.bytes),contentType:photo.contentType,role:photo.role,originalSha256:photo.originalSha256};
    });
    const descriptors=[];
    for(const photo of copied) {
      const sha256=await step(()=>digest(photo.bytes));
      descriptors.push({sha256,byteLength:photo.bytes.length,contentType:photo.contentType,role:photo.role,...(photo.originalSha256===undefined?{}:{originalSha256:photo.originalSha256})});
    }
    const request={session:scope.session,verifiedProject:scope.verifiedProject,productId,expectedProductVersion,photos:descriptors};
    const draft=planProductPhotoStorage(request);
    if(draft.reason!=="explicit-save-approval-required" || !draft.snapshot) throw new Error("Photo preflight blocked: "+draft.reason);
    return {request,copied,preflightSnapshot:draft.snapshot,snapshot:JSON.stringify({scope:key,preflight:draft.snapshot})};
  }
  return Object.freeze({
    async prepare(input) {
      const prepared=await prepare(input);
      return {approvalRequired:true,snapshot:prepared.snapshot,photos:structuredClone(prepared.request.photos)};
    },
    async save(input,approval) {
      const prepared=await prepare(input);
      if(approval?.confirmed!==true || approval.snapshot!==prepared.snapshot) throw new Error("Explicit exact photo approval required.");
      const approved=planProductPhotoStorage({...prepared.request,approval:{confirmed:true,snapshot:prepared.preflightSnapshot}});
      if(!approved.ready) throw new Error("Photo preflight not ready.");
      const product={productId:prepared.request.productId,expectedProductVersion:prepared.request.expectedProductVersion};
      const currentVersion=await step(()=>provider.readProductVersion(structuredClone(scope),product.productId));
      if(currentVersion!==product.expectedProductVersion) throw new Error("Product version changed before upload.");
      const verified=[];
      try {
        // Preserve source originals before derivatives, even when input order differs.
        const entries=approved.manifest.map((entry,i)=>({entry,input:prepared.copied[i]})).sort((a,b)=>Number(a.entry.role!=="original")-Number(b.entry.role!=="original"));
        for(const {entry,input:photo} of entries) {
          const intent={...entry,projectId:scope.session.projectId,bucket:scope.session.bucket,private:true};
          const create=await step(()=>provider.createPrivateIfAbsent(structuredClone(scope),structuredClone(intent),new Uint8Array(photo.bytes)));
          if(!create || !["created","exists"].includes(create.status) || !id(create.generation)) throw redact();
          // Read back authenticated private bytes, not a public URL or a claimed hash.
          const readback=await step(()=>provider.readPrivateObject(structuredClone(scope),intent.path));
          if(!readback || readback.generation!==create.generation || readback.path!==intent.path
             || readback.ownerId!==intent.ownerId || readback.bucket!==intent.bucket || readback.projectId!==intent.projectId
             || readback.private!==true || readback.contentType!==intent.contentType || !(readback.bytes instanceof Uint8Array)
             || readback.bytes.length!==intent.byteLength || !matchesSignature(readback.bytes,intent.contentType)) throw redact();
          const measured=await step(()=>digest(new Uint8Array(readback.bytes)));
          if(measured!==intent.sha256) throw redact();
          verified.push({...intent,generation:create.generation});
        }
        // Provider CAS must check the exact expected product version and
        // append verified manifests atomically, preserving prior originals.
        const metadata=await step(()=>provider.commitProductManifest(structuredClone(scope),{...product,photos:structuredClone(verified)}));
        if(metadata?.status!=="committed" || typeof metadata.version!=="string" || !metadata.version || metadata.version===product.expectedProductVersion) throw redact();
        return {status:"synthetic-committed",version:metadata.version,photos:structuredClone(verified),publication:"not-published"};
      } catch {
        // No rollback deletes: immutable objects may be valid existing
        // originals or uploaded despite uncertain network outcomes.
        throw redact();
      }
    },
  });
}
