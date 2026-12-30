// Home page photos: up to 8, taking turns, each slowly floating (zoom + drift).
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

section("Setup: 9 photos");
const urls = [];
for (let i = 0; i < 9; i++) {
  const buf = await sharp({ create: { width: 640, height: 400, channels: 3, background: `hsl(${i * 40}, 60%, 55%)` } }).jpeg().toBuffer();
  const fd = new FormData(); fd.append("file", new Blob([buf], { type: "image/jpeg" }), `h${i}.jpg`);
  urls.push((await (await fetch(BASE + "/api/upload", { method: "POST", body: fd, headers: { cookie: o.cookieHeader() } })).json()).url);
}
const content = (await o.get("/api/site/content")).json.content;
r = await o.put("/api/site/content", { content: { ...content, heroPhotos: urls } });
check("saves", r.status === 200, short(r));
const saved = (await o.get("/api/site/content")).json.content.heroPhotos;
check("keeps up to 8 home page photos", saved.length === 8 && saved[7] === urls[7], String(saved.length));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const slides = page.locator(".cc-hero-photo .cc-slide");
check("8 photos take turns on the home page", await slides.count() === 8);
const anims = await page.locator(".cc-hero-photo img.cc-float").evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName));
check("each photo floats, in varied directions", anims.length === 8 && anims.every((a) => /^cc-float-[0-3]$/.test(a)) && new Set(anims).size === 4, anims.join(","));
check("floating photos stay inside the photo area", await page.locator(".cc-hero-photo").evaluate((e) => getComputedStyle(e).overflow === "hidden"));
const t0 = await page.locator(".cc-hero-photo img.cc-float").first().evaluate((e) => getComputedStyle(e).transform);
await page.waitForTimeout(1500);
const t1 = await page.locator(".cc-hero-photo img.cc-float").first().evaluate((e) => getComputedStyle(e).transform);
check("the photo is actually moving", t0 !== t1, `${t0} → ${t1}`);
await page.screenshot({ path: `${dir}/hero-float.png` });

const still = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
await still.goto(BASE + "/", { waitUntil: "networkidle" });
check("visitors who turn off motion get still photos", (await still.locator(".cc-hero-photo img.cc-float").first().evaluate((e) => getComputedStyle(e).animationName)) === "none");

const ctx = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const m = await ctx.newPage();
await m.goto(BASE + "/website", { waitUntil: "networkidle" });
check("Website manager says up to 8", await m.getByText(/Add up to 8/).isVisible());
check("…and shows 8 photo slots (full, so no empty one)", await m.getByText(/^Photo 8$/).isVisible() && !(await m.getByText(/^Photo 9$/).count()));
await browser.close();
summary();
