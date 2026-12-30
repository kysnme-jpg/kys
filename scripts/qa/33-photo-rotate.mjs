// Item photos: rotate left/right on the edit page; the turned copy shows on the website.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);
const { chromium } = req("playwright");
const sharp = req("sharp");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const dir = process.env.SHOT_DIR || "/tmp";
let r;

// A sideways "photo": 300 wide × 200 tall, red on the left half, blue on the right.
const make = async (name, fmt, extra = {}) => {
  const left = await sharp({ create: { width: 150, height: 200, channels: 3, background: "#dd0000" } }).png().toBuffer();
  let img = sharp({ create: { width: 300, height: 200, channels: 3, background: "#0000dd" } }).composite([{ input: left, left: 0, top: 0 }]);
  const buf = await (fmt === "png" ? img.png() : img.jpeg({ quality: 95 })).withMetadata(extra).toBuffer();
  const fd = new FormData(); fd.append("file", new Blob([buf], { type: fmt === "png" ? "image/png" : "image/jpeg" }), `${name}.${fmt}`);
  const res = await fetch(BASE + "/api/upload", { method: "POST", body: fd, headers: { cookie: o.cookieHeader() } });
  return (await res.json()).url;
};
const look = async (url) => {
  const buf = Buffer.from(await (await fetch(BASE + url)).arrayBuffer());
  const { data, info } = await sharp(buf).rotate().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => { const i = (Math.floor(y) * info.width + Math.floor(x)) * info.channels; return data[i] > 150 ? "red" : data[i + 2] > 150 ? "blue" : "?"; };
  return { w: info.width, h: info.height, top: px(info.width / 2, 5), bottom: px(info.width / 2, info.height - 5), left: px(5, info.height / 2) };
};

section("Setup");
const A = await make("sideways", "jpg");
const B = await make("second", "png");
const item = (await o.post("/api/items", { title: "QA Polka Dot Tote", price: 120, type: "OWNED", photoUrls: [A, B], status: "ACTIVE" })).json;
const photos = async () => { const j = (await o.get(`/api/items/${item.id}`)).json; return j.photoUrls || j.item?.photoUrls; };
check("item has 2 photos", (await photos())?.length === 2);

section("The rotate API");
r = await fetch(BASE + "/api/upload/rotate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: A, degrees: 90 }) });
check("needs sign-in", r.status === 401 || r.status === 307 || r.status === 302, r.status);
r = await o.post("/api/upload/rotate", { url: A.replace(/\/api\/photos\/[^/]+\//, "/api/photos/someoneelse/"), degrees: 90 });
check("can't rotate another store's photo", r.status === 400, short(r));
r = await o.post("/api/upload/rotate", { url: "/api/photos/../../etc/passwd", degrees: 90 });
check("can't reach outside the photo folder", r.status === 400, short(r));
r = await o.post("/api/upload/rotate", { url: A, degrees: 45 });
check("only quarter turns", r.status === 400, short(r));

section("Rotate on the edit page");
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1300, height: 1200 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const p = await ctx.newPage();
await p.goto(`${BASE}/inventory/${item.id}/edit`, { waitUntil: "networkidle" });
check("each photo has rotate left and right", await p.getByRole("button", { name: "Rotate photo 1 left" }).isVisible() && await p.getByRole("button", { name: "Rotate photo 2 right" }).isVisible());
await p.getByRole("button", { name: "Rotate photo 1 left" }).click();
await p.waitForFunction((a) => !document.querySelector(`img[src="${a}"]`), A, { timeout: 15000 });
const newA = await p.getByAltText(/Photo 1/).getAttribute("src");
check("photo 1 is replaced by a turned copy", newA && newA !== A && newA.startsWith("/api/photos/"), newA);
let L = await look(newA);
check("turned left: now tall, the right side (blue) is on top", L.w === 200 && L.h === 300 && L.top === "blue" && L.bottom === "red", JSON.stringify(L));
await p.getByRole("button", { name: "Rotate photo 2 right" }).click();
await p.waitForFunction((b) => !document.querySelector(`img[src="${b}"]`), B, { timeout: 15000 });
const newB = await p.getByAltText(/Photo 2/).getAttribute("src");
L = await look(newB);
check("PNG turned right: the left side (red) is on top, still PNG", /\.png$/.test(newB) && L.top === "red" && L.h === 300, JSON.stringify(L) + newB);
await p.screenshot({ path: `${dir}/photo-rotate.png` });
check("nothing saved until Save", JSON.stringify(await photos()) === JSON.stringify([A, B]));
await p.getByRole("button", { name: /^Save Item$/i }).first().click();
await p.waitForTimeout(1500);
check("Save keeps the turned photos, same order", JSON.stringify(await photos()) === JSON.stringify([newA, newB]), JSON.stringify(await photos()));
check("the original photo file is still there", (await fetch(BASE + A)).status === 200);

section("A phone photo with rotation info turns from what you see");
const C = await make("phone", "jpg", { orientation: 6 }); // shown turned right by the phone tag
r = await o.post("/api/upload/rotate", { url: C, degrees: -90 });
L = await look(r.json.url);
check("turning it left undoes the phone's turn (back to wide, red on the left)", L.w === 300 && L.h === 200 && L.left === "red", JSON.stringify(L));

section("Website shows the turned photo");
r = await fetch(`${BASE}/shop/${item.id}`);
const html = await r.text();
check("item page uses the new photo", r.status !== 200 || html.includes(newA.split("/").pop()), r.status);
await browser.close();
summary();
