// Trusted application schemas define the required inputs and approved question text.
// Accepted means a separate validator has accepted a value; never treat model confidence as acceptance.
export function evaluateBrief(required,accepted){
  if(!Array.isArray(required)||required.length<1||required.length>64||
     !required.every(x=>x&&typeof x.id==='string'&&/^[A-Za-z0-9_.:-]{1,80}$/.test(x.id)&&
       typeof x.question==='string'&&x.question.trim().length>0&&x.question.length<=500)||
     new Set(required.map(x=>x.id)).size!==required.length)throw new Error('Invalid trusted brief schema');
  if(!accepted||typeof accepted!=='object'||Array.isArray(accepted))throw new Error('Invalid accepted-input map');
  const allowed=new Set(required.map(x=>x.id));
  if(Object.keys(accepted).some(k=>!allowed.has(k)||typeof accepted[k]!=='boolean'))throw new Error('Invalid acceptance flag');
  const questions=required.filter(x=>!Object.hasOwn(accepted,x.id)||accepted[x.id]!==true).map(x=>({id:x.id,question:x.question}));
  return {status:questions.length?'needs_input':'ready_for_validation',missing:questions.length,questions};
}
