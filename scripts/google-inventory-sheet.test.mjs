import assert from 'node:assert/strict';
import {test} from 'node:test';
import { HEADERS, makeInventorySheetExport, prepareInventorySheetImport, confirmInventorySheetImport } from './google-inventory-sheet.mjs';
const source={ownerUid:'sonia-test',projectId:'gardenia-test',spreadsheetId:'synthetic-file',tabId:3};
const fields={name:'Chair',category:'Seating',priceCents:2350,ownedQuantity:10,description:'Actual chair',dimensions:'24 in',photoIds:['photo1']};
const current=[{sku:'SKU-001',revision:'r1',fields}];
const literal=x=> x==='' ? null : typeof x==='number'?{numberValue:x}:{stringValue:x};
const grid=rows=>[HEADERS,...rows].map(row=>row.map(literal));
const row=['SKU-001','r1','Chair','Seating','23.50',10,'Actual chair','24 in','photo1'];
const approvedPhotos=[{id:'photo1',sku:'SKU-001',ownerUid:source.ownerUid,projectId:source.projectId,approved:true}];
const base={source,binding:source,baseline:current,current,grid:grid([row]),approvedPhotos,approvedCategories:['Seating'],minimumOwnedQuantity:{'SKU-001':5}};
const prepare=opts=>prepareInventorySheetImport({...base,...opts});
const edit=(i,v)=>row.map((x,n)=>i===n?v:x);
test('RAW export, stable SKU, revision, cents and no hidden product properties',()=>{
 const out=makeInventorySheetExport({source,current:[{...current[0],internal:'not exported'}]});
 assert.equal(out.ready,true); assert.equal(out.valueInputOption,'RAW'); assert.deepEqual(out.values,[HEADERS,row]); assert.equal(out.baseline[0].internal,undefined);
 assert.equal(prepare({}).proposed.length,0);
});
test('draft changes and exact approval snapshot; no current mutation',()=>{
 const p=prepare({grid:grid([edit(2,'Better chair')])}); assert.equal(p.ready,true); assert.deepEqual(p.proposed,[{sku:'SKU-001',expectedRevision:'r1',kind:'patch',fields:{...fields,name:'Better chair'}}]);
 assert.equal(confirmInventorySheetImport(p,{confirmed:true,snapshot:'wrong'}).ready,false);
 assert.equal(confirmInventorySheetImport(p,{confirmed:true,snapshot:p.snapshot}).ready,true);
 assert.equal(confirmInventorySheetImport({...p,proposed:[]},{confirmed:true,snapshot:p.snapshot}).ready,false);
 assert.equal(current[0].fields.name,'Chair');
});
test('changed dashboard never overwritten by stale modified sheet; unchanged sheet no-op',()=>{
 const later=[{...current[0],revision:'r2',fields:{...fields,name:'Dashboard edit'}}];
 assert.equal(prepare({current:later}).proposed.length,0);
 const p=prepare({current:later,grid:grid([edit(2,'Sheet edit')])}); assert.equal(p.ready,false); assert.equal(p.conflicts[0].code,'dashboard-changed'); assert.equal(p.proposed.length,0);
 assert.equal(prepare({grid:grid([edit(1,'r2')])}).conflicts[0].code,'sheet-baseline-mismatch');
});
test('missing rows never delete; case-insensitive duplicates and wrong tenant block whole batch',()=>{
 assert.equal(prepare({grid:grid([])}).proposed.length,0);
 assert.equal(prepare({grid:grid([edit(2,'Better'),edit(0,'sku-001')])}).errors[0].code,'duplicate-sku');
 assert.equal(prepare({binding:{...source,ownerUid:'another-owner'}}).errors[0].code,'source-mismatch');
 assert.equal(prepare({binding:{...source,tabId:4}}).errors[0].code,'source-mismatch');
});
test('reject formulas, malformed header, decimal quantities, price overflow and category',()=>{
 const g=grid([row]); g[1][4]={formulaValue:'=1+2'};
 assert.equal(prepare({grid:g}).errors[0].code,'literal-cells-required');
 for (const [i,v] of [[4,'1.001'],[4,0],[4,'1000001'],[5,'2.5'],[5,-1],[3,'unknown'],[2,'=anything']]) assert.equal(prepare({grid:grid([edit(i,v)])}).ready,false, String(v));
 assert.equal(prepare({grid:[[literal('wrong')]]}).errors[0].code,'schema-invalid');
});
test('stock commitment floor, unknown floor, prior known data not silently cleared',()=>{
 assert.equal(prepare({grid:grid([edit(5,4)])}).errors[0].code,'commitment-floor-unqualified');
 assert.equal(prepare({grid:grid([edit(5,5)])}).ready,true);
 assert.equal(prepare({grid:grid([edit(5,12)]),minimumOwnedQuantity:{}}).ready,false);
 for (const i of [4,5,8]) assert.equal(prepare({grid:grid([edit(i,'')])}).ready,false);
});
test('only approved tenant/product photo IDs, no URL, no cross-tenant or duplicate manifest',()=>{
 for (const photo of ['https://example.com/photo.png','wrong','photo1,photo1']) assert.equal(prepare({grid:grid([edit(8,photo)])}).ready,false);
 const added={id:'photo2',sku:'SKU-001',ownerUid:source.ownerUid,projectId:source.projectId,approved:true};
 assert.equal(prepare({grid:grid([edit(8,'photo1,photo2')]),approvedPhotos:[...approvedPhotos,added]}).ready,true);
 assert.equal(prepare({grid:grid([edit(8,'photo1,photo2')]),approvedPhotos:[...approvedPhotos,{...added,ownerUid:'other'}]}).ready,false);
 assert.equal(prepare({approvedPhotos:[...approvedPhotos,...approvedPhotos]}).errors[0].code,'photo-manifest-duplicate');
});
test('new row explicitly creates draft; no accidental takeover after dashboard creation',()=>{
 const fresh=['SKU-002','NEW','Table','Seating','',0,'','',''];
 const p=prepare({grid:grid([fresh])});
 assert.equal(p.ready,true);assert.equal(p.proposed[0].kind,'create-draft');assert.equal(p.proposed[0].expectedRevision,null);
 assert.equal(prepare({grid:grid([fresh]),current:[...current,{sku:'SKU-002',revision:'r1',fields}]}).conflicts[0].code,'dashboard-changed');
 assert.equal(prepare({grid:grid([fresh.map((v,i)=>i===1?'stale':v)])}).ready,false);
});
