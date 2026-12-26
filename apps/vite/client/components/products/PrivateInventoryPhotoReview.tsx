import { useEffect,useRef,useState } from "react";
import { MAX_REVIEW_BYTES,MAX_REVIEW_FILES,parsePrivatePhotoManifest,verifyPrivatePhotoReference,type PhotoReference } from "../../lib/private-photo-review";

type Preview = PhotoReference & { url:string; width:number; height:number };

/** Owner-only, ephemeral inspection; this is not a catalog image assignment. */
export function PrivateInventoryPhotoReview({ productIds }: { productIds: readonly string[] }) {
  const [manifest,setManifest]=useState<File|null>(null);
  const [files,setFiles]=useState<File[]>([]);
  const [previews,setPreviews]=useState<Preview[]>([]);
  const [issues,setIssues]=useState<string[]>([]);
  const [busy,setBusy]=useState(false);
  const urls=useRef<string[]>([]);
  const manifestInput=useRef<HTMLInputElement>(null), photosInput=useRef<HTMLInputElement>(null);
  const generation=useRef(0);
  const revoke=()=>{urls.current.forEach(url=>URL.revokeObjectURL(url));urls.current=[];};
  useEffect(()=>()=>{generation.current++;revoke();},[]);
  const clear=()=>{generation.current++;revoke();setPreviews([]);setIssues([]);setBusy(false);setFiles([]);setManifest(null);if(manifestInput.current)manifestInput.current.value="";if(photosInput.current)photosInput.current.value="";};
  const run=async()=>{
    if(!manifest||!files.length||busy)return;
    const token=++generation.current;
    revoke();setPreviews([]);setIssues([]);setBusy(true);
    const created:string[]=[];
    try{
      if(manifest.size>128*1024||files.length>MAX_REVIEW_FILES||files.reduce((n,file)=>n+file.size,0)>MAX_REVIEW_BYTES)throw new Error("Choose up to 40 local source photos totaling at most 64 MB and a manifest under 128 KB.");
      const plan=parsePrivatePhotoManifest(JSON.parse(await manifest.text()),productIds);
      const selected=new Map<string,File>();
      for(const file of files){if(selected.has(file.name))throw new Error("Selected files contain duplicate names. Keep only one source file for each name.");selected.set(file.name,file);}
      const result:Preview[]=[], warnings=[...plan.issues];
      for(const reference of plan.references){
        if(token!==generation.current)break;
        const file=selected.get(reference.file);
        if(!file){warnings.push(`${reference.sku}: source file not selected.`);continue;}
        const verified=await verifyPrivatePhotoReference(reference,file);
        if(token!==generation.current)break;
        if(!verified){warnings.push(`${reference.sku}: source hash, raster type or size did not match. Nothing is assigned.`);continue;}
        const url=URL.createObjectURL(verified.blob);created.push(url);
        result.push({...reference,url,width:verified.raster.width,height:verified.raster.height});
      }
      if(token===generation.current){urls.current=created;setPreviews(result);setIssues(warnings);}
      else created.forEach(url=>URL.revokeObjectURL(url));
    }catch(failure){created.forEach(url=>URL.revokeObjectURL(url));if(token===generation.current)setIssues([failure instanceof Error?failure.message:"Local reference review failed."]); }
    finally{if(token===generation.current)setBusy(false);}
  };
  return <details className="border border-border bg-card p-ds-lg">
    <summary className="type-label min-h-11 cursor-pointer py-ds-sm">Review source photos privately</summary>
    <p className="type-caption mt-ds-sm text-muted-foreground">Select a local photo manifest and its original JPEG/PNG files. Hashes and exact SKUs are checked in this browser. Photos remain reference-only; no product, cloud, catalog or publication changes are made. Axiom is not required.</p>
    <div className="mt-ds-lg grid gap-ds-md sm:grid-cols-2">
      <label className="ds-field"><span className="ds-field-label">Local source manifest (.json)</span><input ref={manifestInput} type="file" accept="application/json,.json" disabled={busy} className="ds-input" onChange={event=>setManifest(event.target.files?.[0]??null)} /></label>
      <label className="ds-field"><span className="ds-field-label">Original photo files</span><input ref={photosInput} type="file" accept="image/jpeg,image/png" multiple disabled={busy} className="ds-input" onChange={event=>setFiles(Array.from(event.target.files??[]))} /></label>
    </div>
    <div className="mt-ds-md flex flex-wrap gap-ds-sm"><button type="button" className="ds-button ds-button-secondary min-h-11" disabled={busy||!manifest||!files.length} onClick={()=>{void run();}}>{busy?"Checking source files…":"Review on this device"}</button><button type="button" className="ds-button ds-button-secondary min-h-11" onClick={clear}>Clear references</button></div>
    {previews.length>0&&<p role="status" className="type-caption mt-ds-md">{previews.length} hash-matched source references · not approved for publication.</p>}
    {issues.length>0&&<ul role="status" className="type-caption mt-ds-md list-disc pl-ds-lg text-muted-foreground">{issues.map((issue,index)=><li key={index}>{issue}</li>)}</ul>}
    {previews.length>0&&<ul className="mt-ds-lg grid grid-cols-2 gap-ds-md sm:grid-cols-3">{previews.map(photo=><li key={photo.sha256} className="min-w-0 border border-border p-ds-sm"><img src={photo.url} alt={`Source reference for ${photo.sku}${photo.variant?` — ${photo.variant}`:""}`} className="aspect-square w-full object-contain bg-muted" loading="lazy" decoding="async" /><p className="type-label mt-ds-sm break-words">{photo.sku}{photo.variant?` · ${photo.variant}`:""}</p><p className="type-caption mt-ds-xs text-muted-foreground">{photo.width} × {photo.height} · {photo.review}</p><p className="type-caption mt-ds-xs">Source reference only</p></li>)}</ul>}
  </details>;
}
