import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { isAbsolute } from 'node:path';

const origin='http://127.0.0.1:41793';
const playwright=process.env.AXIOM_PLAYWRIGHT_MODULE;
const executablePath=process.env.AXIOM_BROWSER;
assert(isAbsolute(playwright || '') && isAbsolute(executablePath || ''), 'Provide absolute paths for temporary Playwright and browser.');
const {chromium}=await import(pathToFileURL(playwright).href);
const browser=await chromium.launch({headless:true,executablePath});
const checks=[];
const runtimeErrors=[];
const duplicates=[];
const ownerAccess=[];
const ownerPaths=['','/quotes','/orders','/calendar','/clients','/email','/products','/categories','/gallery','/journal','/website','/intelligence','/analytics','/atelier','/connections','/data','/settings'];
const record=async (name,fn)=>{
 const start=Date.now();
 try {await fn(); checks.push({name,status:'pass',durationMs:Date.now()-start});}
 catch (error) {checks.push({name,status:'fail',errorClass:error.name,checkLine:(error.stack||'').match(/qualify-gardenia-local\.mjs:(\d+)/)?.[1]||null,durationMs:Date.now()-start});}
};
try {
 const ctx=await browser.newContext({viewport:{width:1440,height:950},serviceWorkers:'block',acceptDownloads:false});
 let blockedExternal=0, blockedExternalMutation=0, blockedMutation=0;
 await ctx.route('**/*',route=>{
   const request=route.request();
   if(new URL(request.url()).origin!==origin){blockedExternal++;if(!['GET','HEAD'].includes(request.method()))blockedExternalMutation++;return route.abort();}
   if(!['GET','HEAD'].includes(request.method())) {blockedMutation++;return route.abort();}
   return route.continue();
 });
 const page=await ctx.newPage();
 page.setDefaultTimeout(10000);
 page.on('pageerror',error=>runtimeErrors.push(error.name));
 async function scanIds(label){
   const count=await page.locator('[id]').evaluateAll(nodes=>{const seen=new Set(), dup=new Set(); for(const node of nodes){if(seen.has(node.id))dup.add(node.id);seen.add(node.id);} return dup.size;});
   if(count)duplicates.push({name:label,count});
 }
 async function go(path,landmark){
   const response=await page.goto(origin+path);
   assert(response && response.ok());
   await landmark.waitFor({state:'visible'});
   await scanIds(path);
 }
 await record('home',async()=>{await go('/',page.locator('main h1').first());});
 await record('public-invalid-route-recovery',async()=>{await go('/axiom-qa-not-a-page',page.getByText('A little off the path.',{exact:true})); await page.getByRole('link',{name:'Back to Gardenia'}).click(); await page.waitForURL(origin+'/');});
 await record('catalog-search-and-pagination',async()=>{
   await go('/rentals',page.getByRole('region',{name:'Rental results'}));
   const region=page.getByRole('region',{name:'Rental results'});
   const cards=()=>region.locator('h3 a[href^="/rentals/"]');
   await cards().first().waitFor();
   const first=await cards().first().getAttribute('href');
   const totalPages=Math.max(1,await page.getByLabel('Results page').locator('option').count());
   assert(totalPages<=10);
   checks.push({name:'pagination-fixture',status:totalPages>1?'pass':'unknown',pages:totalPages});
   const paths=new Set();
   for(let i=1;i<=totalPages;i++){
     if(i>1){await page.getByLabel('Next page',{exact:true}).click();await page.waitForFunction(expected=>document.querySelector('[aria-label="Results page"]')?.value===expected,String(i));}
     for(const link of await cards().all()){const path=await link.getAttribute('href');assert(path && /^\/rentals\/[^/?#]+$/.test(path),'Invalid public product href'); const url=new URL(path,origin); assert(url.origin===origin && /^\/rentals\/[^/]+$/.test(url.pathname),'Non-product route'); paths.add(url.pathname);}
   }
   assert(paths.size>0 && paths.size<=100 && first);
   for(const path of paths){await go(path,page.locator('#rental-product-heading'));}
   await go('/rentals',region);
   await page.locator('#collection-search').fill('axiom-no-such-fixture');
   await region.getByText('No pieces found.',{exact:true}).waitFor();
   await page.locator('#collection-search').fill('');
   await cards().first().waitFor();
   checks.push({name:'public-product-details',status:'pass',count:paths.size});
 });
 await record('custom-inspiration-local-selection',async()=>{
   await go('/custom-pieces',page.locator('#custom-request-heading'));
   const input=page.locator('#custom-inspiration');
   const png=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=24;canvas.height=18;const context=canvas.getContext('2d');context.fillStyle='#5c6781';context.fillRect(0,0,24,18);return canvas.toDataURL('image/png').split(',')[1];});
   const upload=()=>input.setInputFiles({name:'synthetic-reference.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
   await upload();await page.getByRole('img',{name:'Uploaded reference 1',exact:true}).waitFor();
   await upload();await page.getByText('Duplicate images were skipped. Your existing images have been kept.',{exact:true}).waitFor();
   assert.equal(await page.getByRole('img',{name:/Uploaded reference/}).count(),1);
   await page.getByRole('button',{name:'Remove image 1',exact:true}).click();assert.equal(await page.getByRole('img',{name:/Uploaded reference/}).count(),0);
   // No form submission, customer identifiers, remote upload or inquiry.
 });
 await record('quote-stable-line-order',async()=>{
   const add=async(name,quantity)=>{
     await go('/rentals',page.getByRole('region',{name:'Rental results'}));
     await page.locator('#collection-search').fill(name);
     await page.getByRole('link',{name,exact:true}).click();
     await page.locator('#product-event-date').waitFor();
     const date=new Date();date.setDate(date.getDate()+7);
     await page.locator('#product-event-date').fill(date.toISOString().slice(0,10));
     await page.locator('#product-quantity').fill(String(quantity));
     await page.getByRole('button',{name:'Add to my quote',exact:true}).click();
     await page.getByText(`${quantity} added. Your celebration is taking shape.`,{exact:true}).waitFor();
   };
   const first='Gold Infinity Chair',second='Gold Infinity Table';
   await add(first,1);await add(second,1);
   const lines=page.locator('#quote-items-heading').locator('..').locator('..');
   await go('/quote',page.locator('#quote-items-heading'));
   const titles=()=>lines.locator('li h3').allTextContents();
   assert.deepEqual(await titles(),[first,second]);
   const quantity=page.getByRole('spinbutton',{name:`Quantity of ${first}`,exact:true});
   await quantity.fill('2');await page.waitForFunction(()=>document.querySelector('[aria-label="Quantity of Gold Infinity Chair"]')?.getAttribute('aria-valuenow')==='2');
   assert.deepEqual(await titles(),[first,second]);assert(await quantity.evaluate(el=>document.activeElement===el));
   await add(first,1);await go('/quote',page.locator('#quote-items-heading'));
   assert.deepEqual(await titles(),[first,second]);assert.equal(await quantity.inputValue(),'3');
   await page.getByRole('button',{name:`Remove ${first} from quote`,exact:true}).click();await page.getByRole('button',{name:`Remove ${second} from quote`,exact:true}).click();
   assert.deepEqual(await titles(),[]);
   // Only synthetic local selections; no request submission or payment.
 });
 await record('planner-150-guests',async()=>{
   await go('/planner',page.locator('#planner-guests'));
   await page.locator('#planner-guests').fill('150');
   await page.locator('#planner-seats').fill('8');
   await page.getByLabel('Estimated dining tables').waitFor();
   assert.equal((await page.getByLabel('Estimated dining tables').innerText()).trim(),'19');
 });
 for(const suffix of ownerPaths){
   await record('owner-signed-out'+suffix,async()=>{
     const path='/dashboard'+suffix;
     await go(path,page.locator('[data-studio-route]'));
     assert.equal(await page.locator('[data-studio-route]').getAttribute('data-studio-route'),path);
     // Data/access and Connections are intentionally reachable signed out; do not click their actions.
     if(!['/data','/connections'].includes(suffix)){
       const gate=page.getByText('Sign in to continue your work',{exact:true});
       await gate.waitFor({state:'visible',timeout:3000}).catch(()=>{});
       ownerAccess.push({route:path,gateVisible:await gate.isVisible(),scope:'local navigation only; cloud auth not qualified'});
     }
   });
 }
 await record('mobile-home',async()=>{await page.setViewportSize({width:390,height:844}); await go('/',page.locator('main h1').first());});
 await ctx.close();
 console.log(JSON.stringify({scope:'static loopback only, no live/authenticated operations',checks,ownerAccess,duplicates,runtimeErrorClasses:runtimeErrors,blockedExternal,blockedExternalMutation,blockedMutations:blockedMutation},null,2));
 if(checks.some(c=>c.status==='fail')||duplicates.length||runtimeErrors.length||blockedMutation)process.exitCode=1;
} finally {await browser.close();}
