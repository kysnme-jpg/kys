// Item photos: Replace swaps in a new picture in the same spot; the item and SKU stay the same.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);
const { chromium } = req("playwright");
const sharp = req("sharp");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const dir = process.env.SHOT_DIR || "/tmp";

const file = async (name, color) => { const f = `${dir}/qa-replace-${name}.png`; await sharp({ create: { width: 200, height: 200, channels: 3, background: color } }).png().toFile(f); return f; };
const upload = async (f) => { const fd = new FormData(); fd.append("file", new Blob([fs.readFileSync(f)], { type: "image/png" }), "x.png"); return (await (await fetch(BASE + "/api/upload", { method: "POST", body: fd, headers: { cookie: o.cookieHeader() } })).json()).url; };

section("Setup");
const SKU = `QA-SWAP-${Date.now() % 100000}`;
const urls = [];
for (const [n, c] of [["A", "#cc3355"], ["B", "#3355cc"], ["C", "#33aa55"], ["D", "#aaaa33"], ["E", "#33aaaa"], ["F", "#aa33aa"], ["G", "#663300"], ["H", "#006633"], ["I", "#330066"], ["J", "#999999"]]) urls.push(await upload(await file(n, c)));
const item = (await o.post("/api/items", { title: "QA Faux Fur Swing Coat", price: 85, type: "OWNED", photoUrls: urls.slice(0, 3), sku: SKU })).json;
const get = async () => { const j = (await o.get(`/api/items/${item.id}`)).json; return j.item || j; };
check("item made with its SKU and 3 photos", (await get()).sku === SKU && (await get()).photoUrls.length === 3, JSON.stringify(await get()).slice(0, 200));
const newPic = await file("NEW", "#ffffff");

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1300, height: 1200 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const p = await ctx.newPage();
const replace = async (n, path) => {
  const [chooser] = await Promise.all([p.waitForEvent("filechooser"), p.getByRole("button", { name: `Replace photo ${n}` }).click()]);
  await chooser.setFiles(path);
};

section("Replace the main photo");
await p.goto(`${BASE}/inventory/${item.id}/edit`, { waitUntil: "networkidle" });
check("each photo has a Replace button", await p.getByRole("button", { name: "Replace photo 1" }).isVisible() && await p.getByRole("button", { name: "Replace photo 3" }).isVisible());
await replace(1, newPic);
await p.waitForFunction((a) => !document.querySelector(`img[src="${a}"]`), urls[0], { timeout: 15000 });
const shown = await p.locator("img[alt^='Photo ']").evaluateAll((els) => els.map((e) => e.getAttribute("src")));
check("new picture takes photo 1's place; the others stay put", shown.length === 3 && !urls.includes(shown[0]) && shown[1] === urls[1] && shown[2] === urls[2], JSON.stringify(shown));
check("nothing saved until Save", JSON.stringify((await get()).photoUrls) === JSON.stringify(urls.slice(0, 3)));
await p.screenshot({ path: `${dir}/photo-replace.png` });
await p.getByRole("button", { name: /^Save Item$/i }).first().click();
await p.waitForTimeout(1500);
let it = await get();
check("after Save: new main photo, same item, same SKU", JSON.stringify(it.photoUrls) === JSON.stringify(shown) && it.id === item.id && it.sku === SKU, JSON.stringify(it.photoUrls));
const px = await sharp(Buffer.from(await (await fetch(BASE + it.photoUrls[0])).arrayBuffer())).raw().toBuffer();
check("photo 1 really is the new (white) picture", px[0] > 240 && px[1] > 240 && px[2] > 240);

section("Up to 10 photos; Replace works even at the limit");
await o.patch(`/api/items/${item.id}`, { photoUrls: urls.slice(0, 6) });
await p.goto(`${BASE}/inventory/${item.id}/edit`, { waitUntil: "networkidle" });
check("with 6 photos you can still add 4 more", await p.getByText(/4 remaining/).isVisible());
await o.patch(`/api/items/${item.id}`, { photoUrls: urls });
await p.goto(`${BASE}/inventory/${item.id}/edit`, { waitUntil: "networkidle" });
check("all 10 photos shown, no upload box at 10", (await p.locator("img[alt^='Photo ']").count()) === 10 && !(await p.getByText("Drop photos here").isVisible()));
await replace(4, newPic);
await p.waitForFunction((a) => !document.querySelector(`img[src="${a}"]`), urls[3], { timeout: 15000 });
const shown6 = await p.locator("img[alt^='Photo ']").evaluateAll((els) => els.map((e) => e.getAttribute("src")));
check("photo 4 swapped, still 10 photos", shown6.length === 10 && !urls.includes(shown6[3]) && shown6[2] === urls[2] && shown6[4] === urls[4], JSON.stringify(shown6));
await browser.close();
summary();
