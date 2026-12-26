import assert from "node:assert/strict";
import { createRequire } from "node:module";

// Run only against an isolated loopback preview with synthetic/browser-local state.
// playwright-core and Chromium are supplied by the local test environment;
// this test does not install a package or communicate with live services.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const origin = new URL(process.env.GARDENIA_PREVIEW_URL || "http://127.0.0.1:41831");
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(origin.hostname), "Use only a loopback preview");
assert.ok(["http:","https:"].includes(origin.protocol));
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
});
try {
  const context = await browser.newContext({ viewport:{ width:1280, height:800 } });
  await context.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const snapshots = [];
  async function check(label, dialogExpected) {
    // Await the viewer/route state and a paint before measuring actual DOM.
    if (dialogExpected) await page.locator("dialog[open]").waitFor({state:"visible"});
    else await page.locator("dialog[open]").waitFor({state:"hidden"});
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const snapshot = await page.evaluate(() => ({
      story: document.querySelectorAll("main > .gallery-album-story").length,
      title: document.querySelectorAll("h1#gallery-title").length,
      photoGrid: document.querySelectorAll("#gallery-results").length,
      photoCount: document.querySelectorAll("main > .gallery-album-story button[data-gallery-photo]").length,
      links: Array.from(document.querySelectorAll("main > .gallery-album-story a")).filter(link => link.textContent.trim()==="All galleries").length,
      dialog: document.querySelectorAll("dialog[open]").length,
    }));
    snapshots.push({label,...snapshot});
    assert.deepEqual(snapshot,{story:1,title:1,photoGrid:1,photoCount:10,links:2,dialog:dialogExpected?1:0}, label);
  }

  await page.goto(new URL("/gallery",origin).href,{waitUntil:"domcontentloaded"});
  await page.getByRole("link",{name:"Explore Vows & Reverie, 10 photographs"}).click({timeout:30000});
  await page.getByRole("heading",{name:"Vows & Reverie",exact:true}).first().waitFor({timeout:15000});
  await check("album",false);
  await page.getByRole("button",{name:"Story view"}).click();
  assert.equal(await page.locator("#gallery-results").getAttribute("data-view"),"story");
  await page.getByRole("button",{name:"Enlarge A Quiet Moment Beneath the Greenery"}).click();
  await check("open viewer",true);
  await page.getByRole("button",{name:"Next photograph",exact:true}).filter({visible:true}).first().click();
  await page.getByRole("button",{name:"Save to your inspiration",exact:true}).waitFor();
  await check("next photo",true);
  await page.getByRole("button",{name:"Save to your inspiration",exact:true}).click();
  await page.getByRole("button",{name:"Saved to your inspiration",exact:true}).waitFor();
  await check("save",true);
  await page.getByRole("button",{name:"Saved to your inspiration",exact:true}).click();
  await page.getByRole("button",{name:"Save to your inspiration",exact:true}).waitFor();
  await check("unsave",true);
  await page.getByRole("button",{name:"Close photograph and return to gallery"}).click();
  await check("close viewer",false);
  assert.equal(await page.locator("#gallery-results").getAttribute("data-view"),"story","gallery layout survives viewer interactions");
  await page.getByRole("button",{name:"Enlarge Purple Petals, Close Together"}).click();
  await check("reopen viewer",true);
  await page.keyboard.press("Escape");
  await check("escape viewer",false);
  await page.getByRole("link",{name:"All galleries",exact:true}).first().click();
  await page.getByRole("heading",{name:"Celebrations in bloom."}).waitFor();
  assert.equal(await page.locator(".gallery-album-story").count(),0,"outgoing album is unmounted");
  assert.equal(await page.locator("h1#gallery-title").count(),1,"directory title unique");
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(snapshots,null,2));
} finally { await browser.close(); }
