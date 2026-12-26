/**
 * Synthetic local product image stage reference. No network, image model,
 * filesystem, app UI, cloud training or publication. Requires an explicit
 * binary mask; does NOT infer segmentation, shape, perspective or new detail.
 * Operates on decoded RGBA pixels supplied by the synthetic harness.
 */
const MAX_SIDE=1024;
const MAX_OPTIONS=6;
const treatments=Object.freeze([
  {id:"neutral",gain:1,scale:1},
  {id:"soft-lift",gain:1.06,scale:1},
  {id:"soft-dim",gain:0.94,scale:1},
  {id:"neutral-2x",gain:1,scale:2},
  {id:"soft-lift-2x",gain:1.06,scale:2},
  {id:"soft-dim-2x",gain:0.94,scale:2},
].map(Object.freeze));
const validId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const validSize=x=>Number.isSafeInteger(x)&&x>0&&x<=MAX_SIDE;
const cap=x=>Math.max(0,Math.min(255,Math.round(x)));
const cloneRaster=r=>({width:r.width,height:r.height,pixels:new Uint8Array(r.pixels)});
function validateRaster(r) {
  if(!r||!validSize(r.width)||!validSize(r.height)||!(r.pixels instanceof Uint8Array)||r.pixels.length!==r.width*r.height*4) throw new Error("Bounded decoded RGBA raster required.");
  return cloneRaster(r);
}
function validateMask(mask,size) {
  if(!(mask instanceof Uint8Array)||mask.length!==size||!mask.every(v=>v===0||v===255)||!mask.some(v=>v===255)||!mask.some(v=>v===0)) return null;
  return new Uint8Array(mask);
}
async function hash(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
}
const hashText=text=>hash(new TextEncoder().encode(text));
async function rasterDigest(r) {
  const header=new TextEncoder().encode(r.width+"x"+r.height+"x4:");
  const bytes=new Uint8Array(header.length+r.pixels.length);
  bytes.set(header);bytes.set(r.pixels,header.length);
  return hash(bytes);
}
function scopeId(scope){
  if(!scope||scope.kind!=="synthetic"||!validId(scope.ownerId)||!validId(scope.epoch)) throw new Error("Synthetic owner stage context required.");
  return JSON.stringify([scope.ownerId,scope.epoch]);
}
function render(original,mask,treatment) {
  const {scale,gain}=treatment;
  // Uniform nearest-neighbor enlargement preserves geometry; it adds no true detail.
  const width=original.width*scale,height=original.height*scale;
  if(width>MAX_SIDE||height>MAX_SIDE)throw new Error("Treatment exceeds bounded raster size.");
  const pixels=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const src=Math.floor(y/scale)*original.width+Math.floor(x/scale),dst=(y*width+x)*4;
    const opacity=(mask[src]/255)*(original.pixels[src*4+3]/255);
    for(let c=0;c<3;c++)pixels[dst+c]=cap(cap(original.pixels[src*4+c]*gain)*opacity+255*(1-opacity));
    pixels[dst+3]=255;
  }
  return {width,height,pixels};
}
function knownStyle(id){return treatments.some(t=>t.id===id);}
function localHistory(input,ownerId) {
  if(input===undefined)return [];
  if(!Array.isArray(input)||input.length>32)throw new Error("Bounded owner-local treatment history required.");
  return input.map(record=>{
    if(!record||Object.keys(record).length!==3||record.ownerId!==ownerId||!knownStyle(record.treatment)||!["selected","rejected","rolled-back"].includes(record.outcome)) throw new Error("History must belong to the same synthetic owner.");
    return {ownerId, treatment:record.treatment, outcome:record.outcome};
  });
}

/**
 * In-memory A/B decision path. Caller supplies synthetic owner scope and
 * pixels. Returned receipts are content checksums, not identity/auth proofs.
 */
export async function createSyntheticProductImageStage({source,mask,currentOwner,priorLocalFeedback}={}) {
  if(typeof currentOwner!=="function")throw new Error("Synthetic owner stage context required.");
  const first=currentOwner(),key=scopeId(first),ownerId=first.ownerId;
  let revoked=false;
  const check=()=>{
    if(revoked)throw new Error("Stage scope revoked.");
    try{if(scopeId(currentOwner())!==key)throw new Error("Stage scope changed.");}
    catch(error){revoked=true;throw error;}
  };
  const original=validateRaster(source),candidateMask=validateMask(mask,original.width*original.height),valid=candidateMask?.some((value,i)=>value===255&&original.pixels[i*4+3]>0)?candidateMask:null,feedback=localHistory(priorLocalFeedback,ownerId);
  check();
  const originalSha256=await rasterDigest(original);check();
  const maskSha256=valid?await hash(valid):null;check();
  const options=new Map(),pairs=new Map();
  let selected=null,pairNumber=0;
  const stages=()=>[
    {stage:"preserve-original",status:"complete",sourceSha256:originalSha256},
    {stage:"product-isolation",status:valid?"caller-mask-only":"needs-valid-mask"},
    {stage:"exposure",status:valid?"bounded-pixel-adjustment":"blocked"},
    {stage:"perspective",status:"unsupported-no-verified-geometry"},
    {stage:"resolution",status:valid?"uniform-resize-no-new-detail":"blocked"},
    {stage:"white-studio",status:valid?"masked-white-composite":"blocked"},
    {stage:"catalog-consistency",status:"owner-local-treatment-ranking"},
    {stage:"approval",status:selected?"owner-selected-synthetic":"not-approved"},
  ];
  function rank(){
    // History is bounded, owner-local and changes only proposal ordering.
    const score=t=>feedback.reduce((sum,r)=>sum+(r.treatment===t.id?(r.outcome==="selected"?2:-1):0),0);
    return treatments.filter(t=>!options.has(t.id)&&original.width*t.scale<=MAX_SIDE&&original.height*t.scale<=MAX_SIDE).sort((a,b)=>score(b)-score(a)||treatments.indexOf(a)-treatments.indexOf(b));
  }
  function view(option){return {id:option.id,treatment:structuredClone(option.treatment),raster:cloneRaster(option.raster),receipt:structuredClone(option.receipt),receiptDigest:option.receiptDigest};}
  function remember(treatment,outcome){
    feedback.push({ownerId,treatment,outcome});
    if(feedback.length>32)feedback.splice(0,feedback.length-32);
  }
  let generating=false;
  return Object.freeze({
    plan(){check();return {status:valid?"ready-for-local-compare":"needs-valid-mask",stages:stages(),publication:"none",originalSha256};},
    original(){check();return cloneRaster(original);},
    async generateMore(){
      check();
      if(!valid)return {status:"needs-valid-mask",options:[]};
      if(generating)throw new Error("A comparison is already being prepared.");
      if(options.size>=MAX_OPTIONS)return {status:"treatments-exhausted",options:[]};
      generating=true;
      try{
        const chosen=rank().slice(0,2);
        if(chosen.length<2)return {status:"treatments-exhausted",options:[]};
        const pairId="pair_"+(pairNumber+1),pending=[];
        for(const treatment of chosen){
          const raster=render(original,valid,treatment);
          const outputSha256=await rasterDigest(raster);check();
          const receipt={pairId,treatment:treatment.id,sourceSha256:originalSha256,maskSha256,outputSha256,width:raster.width,height:raster.height,ownerStage:key,background:"white",geometry:"unchanged-uniform-scale",segmentation:"caller-mask-only",perspective:"not-performed",detail:"no-new-detail"};
          const receiptDigest=await hashText(JSON.stringify(receipt));check();
          pending.push({id:treatment.id,treatment,raster,receipt,receiptDigest});
        }
        pairNumber++;
        for(const candidate of pending)options.set(candidate.id,candidate);
        pairs.set(pairId,pending.map(candidate=>candidate.id));
        return {status:"owner-review-required",pairId,options:pending.map(view)};
      } finally {generating=false;}
    },
    approve({confirmed,id,receiptDigest}={}){
      check();
      const option=options.get(id);
      if(confirmed!==true||!option||option.receiptDigest!==receiptDigest)throw new Error("Exact candidate receipt and explicit owner approval required.");
      if(selected===id)return {status:"already-selected",option:view(option),publication:"none"};
      selected=id;
      for(const candidate of pairs.get(option.receipt.pairId))remember(candidate,candidate===id?"selected":"rejected");
      return {status:"owner-selected-synthetic",option:view(option),publication:"none"};
    },
    rollback({confirmed}={}){
      check();
      if(confirmed!==true)throw new Error("Explicit rollback confirmation required.");
      if(selected!==null)remember(selected,"rolled-back");
      selected=null;
      return {status:"original-restored",raster:cloneRaster(original),sourceSha256:originalSha256,publication:"none"};
    },
    localFeedback(){check();return structuredClone(feedback);},
  });
}
