// Gallery photos and flyers show whole (their own shape), not cropped to a square.
import { Session, check, section, summary, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);
const { chromium } = req("playwright");
const sharp = req("sharp");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const dir = process.env.SHOT_DIR || "/tmp";

section("A tall flyer (3:4) and a wide photo (3:2)");
const up = async (w, h, color, name) => {
  const f = `${dir}/qa-${name}.png`;
  await sharp({ create: { width: w, height: h, channels: 3, background: color } }).png().toFile(f);
  const fd = new FormData(); fd.append("file", new Blob([fs.readFileSync(f)], { type: "image/png" }), `${name}.png`);
  return (await (await fetch(BASE + "/api/upload", { method: "POST", body: fd, headers: { cookie: o.cookieHeader() } })).json()).url;
};
const tall = await up(900, 1200, "#7a1f6b", "tall-flyer");
const wide = await up(1200, 800, "#c9a24b", "wide-photo");
let r = await o.post("/api/site/gallery", { title: "QA Tall Flyer", mediaUrl: tall, mediaType: "IMAGE" });
check("flyer added", r.status === 200 || r.status === 201, r.text?.slice(0, 120));
await o.post("/api/site/gallery", { title: "QA Wide Photo", mediaUrl: wide, mediaType: "IMAGE" });

const browser = await chromium.launch();
for (const [label, vp] of [["computer", { width: 1300, height: 1000 }], ["phone", { width: 390, height: 844 }]]) {
  const p = await (await browser.newContext({ viewport: vp })).newPage();
  await p.goto(`${BASE}/gallery`, { waitUntil: "networkidle" });
  const ratio = async (alt) => p.getByAltText(alt).evaluate((img) => { const b = img.getBoundingClientRect(); return { shown: b.height / b.width, real: img.naturalHeight / img.naturalWidth }; });
  const t = await ratio("QA Tall Flyer"), w = await ratio("QA Wide Photo");
  check(`${label}: the whole flyer shows (3:4, not cropped)`, Math.abs(t.shown - t.real) < 0.02 && Math.abs(t.real - 1.333) < 0.01, JSON.stringify(t));
  check(`${label}: the wide photo shows whole too (3:2)`, Math.abs(w.shown - w.real) < 0.02, JSON.stringify(w));
  await p.screenshot({ path: `${dir}/gallery-${label}.png`, fullPage: true });
}
const p = await browser.newPage({ viewport: { width: 1300, height: 1000 } });
await p.goto(`${BASE}/?site=1`, { waitUntil: "networkidle" });
const home = await p.locator('section[aria-labelledby="cc-gallery"] img').first().evaluate((img) => { const b = img.getBoundingClientRect(); return { shown: b.height / b.width, real: img.naturalHeight / img.naturalWidth }; });
check("home page gallery preview isn't cropped either", Math.abs(home.shown - home.real) < 0.02, JSON.stringify(home));
await browser.close();
summary();
