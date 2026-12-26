import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { isAbsolute } from "node:path";
const origin="http://127.0.0.1:41793";
const modulePath=process.env.AXIOM_PLAYWRIGHT_MODULE, executablePath=process.env.AXIOM_BROWSER;
assert(isAbsolute(modulePath||"")&&isAbsolute(executablePath||""));
const {chromium}=await import(pathToFileURL(modulePath).href);
const browser=await chromium.launch({executablePath,headless:true});
const errors=[], workers=[];let blockedExternal=0,attemptedLocalWrite=0;
const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"block",acceptDownloads:false});
await ctx.route("**/*",route=>{const r=route.request();if(new URL(r.url()).origin!==origin){blockedExternal++;return route.abort();}if(!["GET","HEAD"].includes(r.method())){attemptedLocalWrite++;return route.abort();}return route.continue();});
const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));page.on("worker",w=>workers.push(w.url()));
const ownerPaths=["","/quotes","/orders","/calendar","/clients","/email","/products","/categories","/gallery","/journal","/website","/intelligence","/analytics","/atelier","/connections","/data","/settings"];
try{
 for(const suffix of ownerPaths){
   await page.goto(origin+"/dashboard"+suffix);
   await page.locator("[data-studio-route]").waitFor();
   assert.equal(await page.locator("[data-studio-route]").getAttribute("data-studio-route"),"/dashboard"+suffix);
   if(!["/data","/connections"].includes(suffix))await page.getByText("Sign in to continue your work",{exact:true}).waitFor();
   assert.equal(await page.getByRole("button",{name:"Open workspace Compass",exact:true}).isDisabled(),true);
   assert.equal(await page.locator('dialog[aria-labelledby="admin-onboarding-title"][open]').count(),0);
 }
 await page.goto(origin+"/dashboard/connections?view=launch");
 await page.getByRole("heading",{name:"Four owner connections. Clear responsibilities."}).waitFor();
 const providerNames=await page.locator('section[aria-labelledby="provider-connections-title"] article h3').allTextContents();
 assert.deepEqual(providerNames,["Google / one studio identity","GitHub","Domain (GoDaddy or your registrar)","PayPal"]);
 await page.getByText("Handoff blocked · 0 of 4 verified",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Review PayPal setup",exact:true}).click();
 await page.getByRole("heading",{name:"A safe payment handoff",exact:true}).waitFor();
 assert.match(await page.locator("#paypal-connection-guide").innerText(),/No credentials are collected here, no payment is created/);
 // Fresh public discovery routes do not instantiate the browser JEPA worker
 // or opt into automatic training. Wait beyond its 500ms debounce.
 for(const path of ["/","/gallery","/rentals","/inspiration","/compass-tools?tool=discover&from=%2F"]){
   await page.goto(origin+path);await page.locator("main h1").first().waitFor();await page.waitForTimeout(750);
 }
 const automatic=await page.evaluate(()=>localStorage.getItem("gardenia-jepa-automatic-v1"));
 assert.notEqual(automatic,"on");
 const jepaWorkerCount=()=>workers.filter(url=>/jepa/i.test(url)).length;
 assert.equal(jepaWorkerCount(),0,"fresh build never starts JEPA without explicit invitation");
 await page.goto(origin+"/dashboard/connections?view=adapter");await page.locator("#operations-model-url").waitFor();
 await page.getByRole("button",{name:"Recheck local connection",exact:true}).first().click();
 await page.getByText("Worker responded · no usable weights yet",{exact:true}).waitFor({timeout:20000});
 assert(jepaWorkerCount()>0,"explicit health check starts local worker");
 assert.notEqual(await page.evaluate(()=>localStorage.getItem("gardenia-jepa-automatic-v1")),"on");
 assert.equal(await page.locator('dialog[aria-labelledby="admin-onboarding-title"][open]').count(),0);
 // Layout-only inventory demo exposes no actionable fake quote prices.
 await page.goto(origin+"/rentals?studioPreview=1&catalogDemo=1");
 await page.getByText("Demo catalog preview only. Example labels are not rental rates or stock. Nothing is added to a quote from these cards.",{exact:true}).waitFor();
 const demoCards=page.locator("article.rental-product");await demoCards.first().waitFor();
 assert(await demoCards.count()>0);
 for(const card of await demoCards.all())assert.equal(await card.getByRole("button",{name:"Preview only",exact:true}).isDisabled(),true);
 assert.equal(await page.getByRole("button",{name:/Quick view of/}).count(),0);
 await page.goto(origin+"/rentals?published=1&catalogDemo=1");await page.locator("article.rental-product").first().waitFor();
 assert.equal(await page.getByRole("button",{name:"Preview only",exact:true}).count(),0);
 assert.equal(attemptedLocalWrite,0);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({mobileOwnerRoutes:ownerPaths.length,freshDiscoveryWorkers:0,manualHealthWorker:jepaWorkerCount(),handoffFourProviderGate:"pass",previewDemoActionsDisabled:"pass",blockedExternal,attemptedLocalWrite,errors}));
}finally{await ctx.close();await browser.close();}
