// Smoke test of the built app in headless Chromium: old progress migrates, a round plays through,
// undo works, export/import round-trips, and the app reloads offline.
// Run after `python3 build.py`: node tests/e2e.mjs. In CI it uses the runner's preinstalled Chrome.
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const DIST = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "dist");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const overrides = {}; // path -> content, to simulate a new deploy
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const headers = { "content-type": TYPES[path.extname(p)] || "application/octet-stream", "cache-control": "max-age=600" }; // as GitHub Pages
  if (overrides[p]) { res.writeHead(200, headers).end(overrides[p]); return; }
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404).end(); return; }
  res.writeHead(200, headers).end(fs.readFileSync(f));
}).listen(0);
const url = `http://localhost:${server.address().port}/`;

// CI uses the runner's Chrome; CHROME_PATH points at any other local Chromium (e.g. one newer than playwright-core expects).
const browser = await chromium.launch(process.env.CI ? { channel: "chrome" } : process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const context = await browser.newContext({ acceptDownloads: true });
const page = await context.newPage();
const errors = [];
page.on("pageerror", e => errors.push(e.message));
page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
const ls = k => page.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
let step = "";
const check = async (name, fn) => { step = name; await fn(); console.log("ok -", name); };

try {
  await check("old {b,n,w,t} progress migrates to FSRS", async () => {
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.setItem("stats", JSON.stringify({ "l2|vlevo#r": { b: 3, n: 3, w: 0, t: Date.now() - 864e5 }, "l2|vpravo#r": { b: 1, n: 2, w: 1, t: Date.now() - 864e5 } }));
      localStorage.setItem("sel", JSON.stringify(["l2"]));
      localStorage.setItem("mode", JSON.stringify("mix"));
    });
    await page.reload();
    await page.locator("#go").waitFor();
    await page.locator("#card .stats").waitFor();
    assert.match(await page.locator("#card .stats").innerText(), /1\s*umím/);
    assert.match(await page.locator("#card .note").innerText(), /1 of \d+ unlocked/); // level 3 in CZ → EN still unlocks EN → CZ
    await page.locator("#go").click(); await page.locator("#end").click(); await page.locator("#end").click(); // play one answer-less round to trigger a save
    const st = await ls("stats");
    assert.ok(st["l2|vlevo#r"].s >= 5 && Number.isFinite(st["l2|vlevo#r"].due));
    assert.equal(st["l2|vlevo#r"].b, undefined);
  });

  await check("a round plays through to Hotovo, with a miss repeated in the round, the card never changes size in a round, and the footer never moves", async () => {
    await page.locator("[data-n='10']").click();
    const box = async () => { const c = await page.locator("#card").boundingBox(), f = await page.locator("footer").boundingBox(); return `card ${c.y}+${c.height}, footer ${f.y}`; };
    await page.locator("#go").click();
    assert.equal(await page.locator("#undo").isVisible(), true);
    assert.equal(await page.locator(".chip").first().isDisabled(), true); // decks are locked during a round
    let answers = 0, missed = false;
    const heights = new Set(); // the card is taller off a round (start / Hotovo), but fixed during one
    const footer = async () => (await page.locator("footer").boundingBox()).y, footerY = await footer();
    while (await page.locator("#card .front").count()) {
      heights.add(await box());
      await page.locator("#card").click();
      heights.add(await box());
      if (!missed) { await page.locator("#again").click(); missed = true; } else await page.locator("#know").click();
      if (++answers > 30) throw new Error("round never ended");
    }
    assert.equal(await page.locator("#card b").innerText(), "Hotovo!");
    assert.equal(await footer(), footerY, "footer moved between the start screen and Hotovo");
    assert.equal(heights.size, 1, `layout moved with the card's content: ${[...heights].join(" | ")}`);
    assert.equal(await page.locator(".missed li").count(), 1);
    assert.equal(await page.locator("#undo").isVisible(), true); // undo stays on the Hotovo screen
    const log = await ls("log");
    assert.equal(Object.values(log).flat().length, answers - 1); // the retry after a miss is not a scheduled review
  });

  await check("undo restores the round and the side's schedule", async () => {
    const before = await ls("log"), n = Object.values(before).flat().length;
    await page.locator("#undo").click();
    assert.ok(await page.locator("#card .answer").isVisible());
    assert.ok(Object.values(await ls("log")).flat().length <= n);
    await page.locator("#know").click();
    await page.locator("#home").click();
    assert.equal(await page.locator("#undo").isVisible(), false); // hidden on the start screen
  });

  let backup;
  await check("export downloads a backup", async () => {
    const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#export").click()]);
    assert.match(dl.suggestedFilename(), /^karticky-\d{4}-\d{2}-\d{2}\.json$/);
    backup = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
    assert.equal(backup.app, "karticky");
    assert.deepEqual(backup.stats, await ls("stats"));
  });

  await check("import replaces progress after a confirm", async () => {
    await page.evaluate(() => { localStorage.removeItem("stats"); localStorage.removeItem("log"); });
    await page.reload();
    page.once("dialog", d => d.dismiss());
    await page.locator("#file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
    await page.waitForTimeout(200);
    assert.equal(await ls("stats"), null); // cancelled: nothing changed
    page.once("dialog", d => d.accept());
    await page.locator("#file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
    await page.waitForFunction(() => localStorage.getItem("stats"));
    assert.deepEqual(await ls("stats"), backup.stats);
    assert.deepEqual(await ls("log"), backup.log);
    page.once("dialog", d => { assert.match(d.message(), /isn't a Kartičky backup/); d.accept(); });
    await page.locator("#file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
    await page.waitForTimeout(200);
    assert.deepEqual(await ls("stats"), backup.stats);
  });

  await check("a Stavba vět round: tap a form per gap, the question survives a reload, Další grades it, one side per rule", async () => {
    await page.evaluate(() => localStorage.setItem("sel", JSON.stringify(["vety"])));
    await page.reload();
    await page.locator("#go").click();
    const prompt = await page.locator("#card .prompt").innerText();
    assert.equal(await page.locator("#actions").evaluate(e => getComputedStyle(e).visibility), "hidden"); // keeps its space until answered
    await page.reload();
    assert.equal(await page.locator("#card .prompt").innerText(), prompt); // same question after a reload
    await page.locator("#card").click(); // tapping the card doesn't reveal anything
    assert.equal(await page.locator("#card .back").count(), 0);
    while (await page.locator(".tile").count()) await page.locator(".tile").first().click();
    assert.equal(await page.locator("#next").isVisible(), true);
    assert.equal(await page.locator("#know").isVisible(), false);
    const right = await page.locator("#card .wrong").count() === 0;
    await page.locator("#next").click();
    const st = await ls("stats"), keys = Object.keys(st).filter(k => k.startsWith("vety|"));
    assert.equal(keys.length, 1);
    assert.equal(st[keys[0]].w, right ? 0 : 1);
    await page.locator("#undo").click(); // undo asks the same question again
    assert.equal(await page.locator("#card .prompt").innerText(), prompt);
    assert.ok(await page.locator(".tile").count() >= 2);
    await page.locator("#end").click(); await page.locator("#end").click();
    await page.evaluate(() => localStorage.setItem("sel", JSON.stringify(["l2"])));
  });

  await check("works offline after the service worker takes over", async () => {
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 10000 }).catch(async () => { await page.reload(); await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 10000 }); });
    await context.setOffline(true);
    await page.reload();
    await page.locator("#go").click();
    await page.locator("#card").click();
    assert.ok(await page.locator("#card .answer").isVisible());
    await context.setOffline(false);
  });

  await check("a new deploy shows up without relaunching, despite the HTTP cache", async () => {
    await page.locator("#end").click(); await page.locator("#end").click(); // back to the start screen
    const ver = await page.locator("footer .ver").innerText();
    overrides["/index.html"] = fs.readFileSync(path.join(DIST, "index.html"), "utf8").replace(`class="ver">${ver}<`, `class="ver">NEWVER<`);
    overrides["/sw.js"] = fs.readFileSync(path.join(DIST, "sw.js"), "utf8").replace(/const VERSION = "[^"]*"/, 'const VERSION = "test-update"');
    const reloaded = page.waitForEvent("load");
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await reloaded;
    assert.equal(await page.locator("footer .ver").innerText(), "NEWVER");
  });

  assert.deepEqual(errors, [], "no console errors");
  console.log("all e2e checks passed");
} catch (e) {
  console.error(`FAILED at "${step}":`, e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
