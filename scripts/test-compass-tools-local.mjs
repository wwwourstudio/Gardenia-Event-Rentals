import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {isAbsolute} from 'node:path';
const origin='http://127.0.0.1:41794';
const modulePath=process.env.AXIOM_PLAYWRIGHT_MODULE, executablePath=process.env.AXIOM_BROWSER;
assert(isAbsolute(modulePath||'')&&isAbsolute(executablePath||''));
const {chromium}=await import(pathToFileURL(modulePath).href);
const browser=await chromium.launch({executablePath,headless:true});
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:950},serviceWorkers:'block',acceptDownloads:false});
 let blocked=0, attemptedLocalWrite=0;
 await ctx.route('**/*',route=>{const r=route.request();if(new URL(r.url()).origin!==origin){blocked++;return route.abort();} if(!['GET','HEAD'].includes(r.method())){attemptedLocalWrite++;return route.abort();}return route.continue();});
 // Clipboard is a disposable page-local fixture, not the user's system clipboard.
 await ctx.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.__qaClipboard=text}},configurable:true}));
 const page=await ctx.newPage();
 const runtimeErrors=[];page.on('pageerror',error=>runtimeErrors.push(error.name));
 const target=origin+'/compass-tools?tool=simulate&from=%2F';
 await page.goto(target);
 await page.getByRole('tab',{name:'Compare & save scenarios'}).waitFor();
 await page.waitForFunction(()=>document.title==='Compass — Your Planning Tools | Gardenia Event Decor');
 assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex, nofollow');
 await page.getByRole('tab',{name:'Notebook & tools'}).click();
 await page.getByText('Nothing saved yet.',{exact:false}).waitFor();
 await page.getByRole('button',{name:'Connect my ideas'}).click();
 await page.waitForURL(url=>url.searchParams.get('tool')==='discover'&&url.searchParams.get('from')==='/');
 const discover=page.getByRole('tabpanel',{name:'Pieces & inspiration'});
 await discover.waitFor();
 assert.equal(await page.getByRole('tab',{name:'Pieces & inspiration'}).getAttribute('aria-selected'),'true');
 await page.waitForFunction(()=>document.activeElement?.id==='tools-panel-discover');
 // First choose a distinct explicit mood; then use a published gallery source if present.
 await discover.getByRole('button',{name:'Garden poetry',exact:true}).click();
 assert.equal(await discover.getByRole('button',{name:'Garden poetry',exact:true}).getAttribute('aria-pressed'),'true');
 const sources=discover.getByRole('button',{name:'Use this mood',exact:true});
 let gallerySelected=false;
 if(await sources.count()){await sources.first().click();gallerySelected=true;}
 await discover.getByRole('button',{name:'Timeless romance',exact:true}).click();
 await page.waitForFunction(()=>[...document.querySelectorAll('#tools-panel-discover button')].some(b=>b.textContent.trim()==='Timeless romance'&&b.getAttribute('aria-pressed')==='true'));
 await discover.getByRole('button',{name:'Select dates',exact:true}).first().click();
 await page.waitForURL(url=>url.searchParams.get('tool')==='prepare'&&url.searchParams.get('from')==='/');
 const full=page.getByRole('tabpanel',{name:'Full event brief'});
 await full.getByLabel('Event date').waitFor();
 await page.waitForFunction(()=>document.activeElement?.id==='compass-plan-date');
 await full.getByRole('button',{name:'Copy brief'}).click();
 await page.waitForFunction(()=>typeof window.__qaClipboard==='string'&&window.__qaClipboard.includes('Direction: Timeless romance'));
 await page.goBack();
 await discover.waitFor();
 assert.equal(await discover.getByRole('button',{name:'Timeless romance',exact:true}).getAttribute('aria-pressed'),'true');
 await page.goForward();
 await full.waitFor();
 await page.goto(origin+'/inspiration');
 const atelier=page.getByRole('group',{name:'Choose one of four styling directions'});
 await atelier.waitFor();
 assert.equal(await atelier.getByRole('button',{name:/Timeless romance/}).getAttribute('aria-pressed'),'true');
 assert.equal(attemptedLocalWrite,0);
 assert.deepEqual(runtimeErrors,[]);
 console.log(JSON.stringify({title:'pass',robots:'pass',notebookToDiscover:'pass',discoverToDateFocus:'pass',browserBackForward:'pass',moodInBriefAndAtelier:'pass',gallerySelected,blockedExternal:blocked,attemptedLocalWrite,runtimeErrors}));
 await ctx.close();
}finally{await browser.close();}

