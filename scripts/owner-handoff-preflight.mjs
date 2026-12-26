// Offline preflight for a prepared customer-owned Gardenia deployment.
// It inspects only caller-provided public Firebase web config and exact candidate rules text.
// Never signs in, provisions, deploys, performs DNS changes, or attests actual IAM.
const TEST_PROJECT='gen-lang-client-0310147797';
const TEST_OWNER='wwwourstudio@gmail.com';
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(x);
const email=x=>typeof x==='string'&&/^[a-z0-9.!#$%&*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(x)&&x.length<=254;
const domain=x=>typeof x==='string'&&x.length<=253&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(x);
function validWebConfig(c,project){
 return c&&typeof c==='object'&&c.projectId===project&&['apiKey','authDomain','appId'].every(k=>nonempty(c[k]))&&
  /^[0-9]+:web:[a-z0-9]+$/i.test(String(c.appId).replace(/^1:/,''))&&domain(c.authDomain.toLowerCase());
}
export function inspectHandoff({expectedProject,ownerEmail,customDomain,studioConfig,publicConfig,rulesText}={}){
 const projectValid=id(expectedProject)&&expectedProject!==TEST_PROJECT;
 const ownerValid=email(ownerEmail)&&ownerEmail.toLowerCase()!==TEST_OWNER;
 const studio=projectValid&&validWebConfig(studioConfig,expectedProject);
 const publicWeb=projectValid&&validWebConfig(publicConfig,expectedProject);
 const both=Boolean(studio&&publicWeb&&studioConfig.appId===publicConfig.appId&&studioConfig.authDomain===publicConfig.authDomain&&studioConfig.apiKey===publicConfig.apiKey);
 // Reject test identifiers even if present only in comments. Explicitly do NOT
 // claim this proves Firestore rules or actual verified role membership.
 const rules=typeof rulesText==='string'&&rulesText.length>0&&!rulesText.toLowerCase().includes(TEST_OWNER)&&!rulesText.includes(TEST_PROJECT);
 const checks={customerProject:projectValid,customerOwner:ownerValid,studioConfig:Boolean(studio),publicConfig:Boolean(publicWeb),matchingApp:both,oldTestIdentityRemoved:rules,customDomain:domain(customDomain)};
 const missing=Object.entries(checks).filter(([,pass])=>!pass).map(([key])=>key);
 return Object.freeze({status:missing.length?'blocked':'configuration_candidate',checks:Object.freeze(checks),missing:Object.freeze(missing),
  remaining:Object.freeze(['verify Google project ownership and owner role','compile and emulator-test Firestore rules','verify authenticated owner and separate customer session','verify Gmail consent and delivery','verify domain ownership, DNS and HTTPS','verify exact reviewed deployment and live inventory/quote roundtrip'])});
}
