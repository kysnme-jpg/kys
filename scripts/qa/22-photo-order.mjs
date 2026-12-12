// Item photos: change the order (arrows, ★ make main, drag) — the first is the main one.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);
const { chromium } = req("playwright");
const sharp = req("sharp");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const dir = process.env.SHOT_DIR || "/tmp";

section("Setup: an item with 3 photos A, B, C");
const urls = [];
for (const [name, color] of [["A", "#cc3355"], ["B", "#3355cc"], ["C", "#33aa55"]]) {
  const f = `${dir}/qa-photo-${name}.png`;
  await sharp({ create: { width: 300, height: 300, channels: 3, background: color } }).png().toFile(f);
  const fd = new FormData(); fd.append("file", new Blob([fs.readFileSync(f)], { type: "image/png" }), `${name}.png`);
  const res = await fetch(BASE + "/api/upload", { method: "POST", body: fd, headers: { cookie: o.cookieHeader() } });
  urls.push((await res.json()).url);
}
const item = (await o.post("/api/items", { title: "QA Bone Boots", price: 60, type: "OWNED", photoUrls: urls })).json;
const order = async () => (await o.get(`/api/items/${item.id}`)).json?.photoUrls || (await o.get(`/api/items/${item.id}`)).json?.item?.photoUrls;
check("starts A, B, C", JSON.stringify(await order()) === JSON.stringify(urls));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1300, height: 1200 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const p = await ctx.newPage();
const open = async () => { await p.goto(`${BASE}/inventory/${item.id}/edit`, { waitUntil: "networkidle" }); };
const save = async () => { await p.getByRole("button", { name: /^Save Item$/i }).first().click(); await p.waitForTimeout(1200); };

section("Move the main photo to last");
await open();
await p.getByRole("button", { name: "Move photo 1 right" }).click();
await p.getByRole("button", { name: "Move photo 2 right" }).click();
await p.screenshot({ path: `${dir}/photo-order.png` });
await save();
check("saved order is B, C, A (main moved to last)", JSON.stringify(await order()) === JSON.stringify([urls[1], urls[2], urls[0]]), JSON.stringify(await order()));

section("★ makes a photo the main one");
await open();
await p.getByRole("button", { name: "Make photo 3 the main photo" }).click();
await save();
check("A is main again: A, B, C", JSON.stringify(await order()) === JSON.stringify(urls), JSON.stringify(await order()));

section("Drag to reorder");
await open();
await p.getByAltText("Photo 3").dragTo(p.getByAltText("Photo 1 (main)"));
await save();
check("dragging C onto the first spot: C, A, B", JSON.stringify(await order()) === JSON.stringify([urls[2], urls[0], urls[1]]), JSON.stringify(await order()));
r: { const r = await new Session("w").get(`/item/${item.id}`); void r; }
await browser.close();
summary();
