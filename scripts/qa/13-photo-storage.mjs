// Photos are shrunk on upload; Settings → Photo storage shrinks older ones in place.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const sharp = createRequire(import.meta.url)("sharp");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const UPLOAD_DIR = process.env.UPLOAD_DIR;

// A noisy 4000×3000 "phone photo" — noise doesn't compress, so it's big like a real one.
const photo = (w, h, fmt, alpha = false) => {
  const ch = alpha ? 4 : 3;
  const raw = Buffer.alloc(w * h * ch);
  for (let i = 0; i < raw.length; i++) raw[i] = (i * 7 + ((i / w) | 0) * 13 + Math.random() * 25) & 255;
  const s = sharp(raw, { raw: { width: w, height: h, channels: ch } });
  return (fmt === "png" ? s.png() : s.jpeg({ quality: 90 })).toBuffer();
};
const upload = async (buf, type, name) => {
  const fd = new FormData();
  fd.append("file", new Blob([buf], { type }), name);
  const res = await fetch(BASE + "/api/upload", { method: "POST", body: fd, headers: { cookie: o.cookieHeader() } });
  return { status: res.status, json: await res.json().catch(() => null) };
};
const fetchImg = async (url) => Buffer.from(await (await fetch(BASE + url)).arrayBuffer());

section("New uploads are shrunk");
const big = await photo(4000, 3000, "jpg");
let r = await upload(big, "image/jpeg", "IMG_1234.jpg");
check("big JPEG uploads", r.status === 200, JSON.stringify(r.json));
let img = await fetchImg(r.json.url);
let m = await sharp(img).metadata();
check(`resized to 2000px wide (was 4000) and much smaller (${(big.length / 1e6).toFixed(1)} MB → ${(img.length / 1e6).toFixed(2)} MB)`, m.width === 2000 && m.height === 1500 && img.length < big.length / 2);
const storeId = r.json.path.split("/")[0];

r = await upload(await photo(3000, 2000, "png"), "image/png", "screenshot.png");
check("opaque PNG photo is saved as a JPEG", r.status === 200 && r.json.url.endsWith(".jpg"), JSON.stringify(r.json));
r = await upload(await photo(600, 600, "png", true), "image/png", "logo.png");
check("PNG with transparency (a logo) stays PNG", r.status === 200 && r.json.url.endsWith(".png"));
const small = await sharp({ create: { width: 400, height: 300, channels: 3, background: "#c48" } }).jpeg({ quality: 70 }).toBuffer();
r = await upload(small, "image/jpeg", "small.jpg");
img = await fetchImg(r.json.url);
check("a small photo is kept as uploaded", img.equals(small));
r = await upload(Buffer.from("not really an image"), "image/jpeg", "broken.jpg");
check("an unreadable image is still accepted as uploaded", r.status === 200);

section("Settings → Photo storage");
check("only staff can see storage", (await new Session("anon").get("/api/storage")).status === 401);
// Old full-size photos, saved before automatic shrinking existed.
const oldNames = ["old-a.jpg", "old-b.jpg"];
for (const n of oldNames) fs.writeFileSync(path.join(UPLOAD_DIR, storeId, n), await photo(4000, 3000, "jpg"));
const oldSize = fs.statSync(path.join(UPLOAD_DIR, storeId, "old-a.jpg")).size;
r = await o.get("/api/storage");
check("report counts photos", r.json?.photos?.count >= 6, short(r));
check("…shows how full the volume is", r.json?.volume?.totalBytes > 0 && r.json.volume.usedBytes > 0);
check("…and finds the 2 older full-size photos", r.json?.shrinkable?.count === 2, JSON.stringify(r.json?.shrinkable));
r = await o.post("/api/storage");
check("Shrink older photos", r.status === 200 && r.json.shrunk === 2 && r.json.remaining === 0 && r.json.savedBytes > 0, short(r));
img = await fetchImg(`/api/photos/${storeId}/old-a.jpg`);
m = await sharp(img).metadata();
check("same link still works, now 2000px and smaller", m.width === 2000 && img.length < oldSize / 2);
r = await o.get("/api/storage");
check("nothing left to shrink", r.json?.shrinkable?.count === 0);
r = await o.post("/api/storage");
check("pressing again does nothing more", r.json.shrunk === 0 && r.json.remaining === 0);
summary();
