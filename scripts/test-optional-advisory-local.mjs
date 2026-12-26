import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { isAbsolute } from "node:path";
const origin="http://127.0.0.1:41793";
const modulePath=process.env.AXIOM_PLAYWRIGHT_MODULE, executablePath=process.env.AXIOM_BROWSER;
assert(isAbsolute(modulePath||"")&&isAbsolute(executablePath||""));
const {chromium}=await import(pathToFileURL(modulePath).href);
const browser=await chromium.launch({executablePath,headless:true});
const fixture="https://advisory.gardenia-synthetic.dev/v1";
const route="/dashboard/connections?view=adapter";
const errors=[];let blockedExternal=0,attemptedLocalWrite=0,advisoryRequests=0;
async function context(malformed=false){
 const ctx=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:"block",acceptDownloads:false});
 await ctx.route("**/*",route=>{const r=route.request();if(new URL(r.url()).origin!==origin){blockedExternal++;if(r.url()===fixture)advisoryRequests++;return route.abort();}if(!["GET","HEAD"].includes(r.method())){attemptedLocalWrite++;return route.abort();}return route.continue();});
 if(malformed)await ctx.addInitScript(()=>localStorage.setItem("gardenia-ops-endpoint-v1","{malformed fixture"));
 return ctx;
}
async function open(ctx){const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));await p.goto(origin+route);await p.locator("#operations-model-url").waitFor();const welcome=p.locator('dialog[aria-labelledby="admin-onboarding-title"]');if(await welcome.isVisible()){await welcome.getByRole("button",{name:"Set up later",exact:true}).click();await welcome.waitFor({state:"hidden"});}return p;}
const state=p=>p.locator("#intelligence-endpoint header p[data-state]");
async function waitState(page,value,text){
 await page.waitForFunction(({value,text})=>document.querySelector("#operations-model-url")?.value===value&&document.querySelector("#intelligence-endpoint header p[data-state]")?.textContent.includes(text),{value,text});
}
try{
 const ctx=await context();const a=await open(ctx),b=await open(ctx);
 assert.equal(await state(a).getAttribute("data-state"),"optional");assert.equal(await state(b).getAttribute("data-state"),"optional");
 assert.equal(await a.getByRole("button",{name:"Review & request advice"}).isDisabled(),true);
 // Setup page intentionally remains reachable signed out. No owner session is forged.
 await a.bringToFront();await a.locator("#operations-model-url").fill(fixture);await a.getByRole("button",{name:"Save endpoint",exact:true}).click();
 await waitState(b,fixture,"Configured");assert.equal(await state(b).getAttribute("data-state"),"configured");
 const oldRevision=await a.evaluate(()=>JSON.parse(localStorage.getItem("gardenia-ops-endpoint-v1")).revision);
 assert.equal(await b.getByRole("button",{name:"Review & request advice"}).isDisabled(),true,"normal owner auth gate remains active");
 await a.getByRole("button",{name:"Remove connection",exact:true}).click();
 await waitState(b,"","Optional service");assert.equal(await state(b).getAttribute("data-state"),"optional");
 assert.equal(await b.getByRole("button",{name:"Review & request advice"}).isDisabled(),true);
 await a.bringToFront();await a.locator("#operations-model-url").fill(fixture);await a.getByRole("button",{name:"Save endpoint",exact:true}).click();
 await waitState(b,fixture,"Configured");
 const newRevision=await b.evaluate(()=>JSON.parse(localStorage.getItem("gardenia-ops-endpoint-v1")).revision);
 assert.notEqual(oldRevision,newRevision);
 await b.bringToFront();await b.getByRole("button",{name:"Remove connection",exact:true}).click();await waitState(a,"","Optional service");
 // Normal core storefront and owner gate remain accessible independently in
 // this fresh tab. No submission, account creation, auth bypass or payment.
 await b.goto(origin+"/");await b.locator("main h1").first().waitFor();
 await b.goto(origin+"/rentals");await b.getByRole("region",{name:"Rental results"}).waitFor();
 await b.locator("#collection-search").fill("Gold Infinity Chair");await b.getByRole("link",{name:"Gold Infinity Chair",exact:true}).click();
 await b.locator("#product-event-date").waitFor();const day=new Date();day.setDate(day.getDate()+7);
 await b.locator("#product-event-date").fill(day.toISOString().slice(0,10));await b.locator("#product-quantity").fill("2");
 await b.getByRole("button",{name:"Add to my quote",exact:true}).click();await b.getByText("2 added. Your celebration is taking shape.").waitFor();
 await b.getByRole("link",{name:"Review my quote",exact:true}).click();await b.locator("[data-quote-page]").first().waitFor();
 assert.match(await b.locator("[data-quote-page]").first().innerText(),/Gold Infinity Chair/i);
 await b.goto(origin+"/planner");await b.locator("#planner-guests").fill("150");
 assert.equal(await b.getByLabel("Estimated dining tables").innerText(),"19");
 await b.goto(origin+"/dashboard/orders");await b.getByText("Sign in to continue your work",{exact:true}).waitFor();
 await ctx.close();
 const malformed=await context(true);const m=await open(malformed);assert.equal(await state(m).getAttribute("data-state"),"optional");assert.equal(await m.locator("#operations-model-url").inputValue(),"");await malformed.close();
 assert.equal(advisoryRequests,0);assert.equal(attemptedLocalWrite,0);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({initialDisconnected:"pass",crossTabConnect:"pass",crossTabWithdraw:"pass",sameUrlRevision:"pass",malformedStorage:"pass",publicHomeCatalogQuotePlanner:"pass",ownerOrderAuthGate:"pass",advisoryRequests,blockedExternal,attemptedLocalWrite,errors}));
}finally{await browser.close();}
