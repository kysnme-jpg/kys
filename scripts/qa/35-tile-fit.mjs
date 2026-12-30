// Home page shop tiles: "Show the whole photo" (default on) shows a tall photo
// uncropped; turning it off fills the tile edge to edge.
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

section("Setup: a tall photo (red head band at the top, blue feet band at the bottom)");
const top = await sharp({ create: { width: 380, height: 60, channels: 3, background: "#dd0000" } }).png().toBuffer();
const bottom = await sharp({ create: { width: 380, height: 60, channels: 3, background: "#0000dd" } }).png().toBuffer();
const buf = await sharp({ create: { width: 380, height: 700, channels: 3, background: "#dddddd" } }).composite([{ input: top, top: 0, left: 0 }, { input: bottom, top: 640, left: 0 }]).jpeg().toBuffer();
const fd = new FormData(); fd.append("file", new Blob([buf], { type: "image/jpeg" }), "tall.jpg");
const url = (await (await fetch(BASE + "/api/upload", { method: "POST", body: fd, headers: { cookie: o.cookieHeader() } })).json()).url;
let content = (await o.get("/api/site/content")).json.content;
check("whole photo is on by default for all three tiles", content.categoryFit?.women === true && content.categoryFit.men === true && content.categoryFit.accessories === true, JSON.stringify(content.categoryFit));
r = await o.put("/api/site/content", { content: { ...content, categoryPhotos: { ...content.categoryPhotos, women: url } } });
check("saved the Women tile photo", r.status === 200, short(r));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const tile = async () => {
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const t = page.locator("a.cc-tile[href='/shop?dept=women']");
  await t.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const box = await t.boundingBox();
  const shot = await t.screenshot();
  const { data, info } = await sharp(shot).raw().toBuffer({ resolveWithObject: true });
  const at = (fx, fy) => { const x = Math.floor(info.width * fx), y = Math.floor(info.height * fy); const i = (y * info.width + x) * info.channels; return [data[i], data[i + 1], data[i + 2]]; };
  return { t, box, at, shot };
};

section("Whole photo (default)");
let T = await tile();
const head = T.at(0.5, 0.02);
check("the head (top of the photo) is in view", head[0] > 150 && head[1] < 90 && head[2] < 90, JSON.stringify(head));
check("the tile keeps its size and shape", Math.abs(T.box.width / T.box.height - 0.8) < 0.02, JSON.stringify(T.box));
check("the space beside the photo is filled (no blank bars)", await T.t.locator(".cc-tile-blur").count() === 1);
fs.writeFileSync(`${dir}/tile-whole.png`, T.shot);

section("Fill the tile (option off)");
content = (await o.get("/api/site/content")).json.content;
await o.put("/api/site/content", { content: { ...content, categoryFit: { ...content.categoryFit, women: false } } });
T = await tile();
const top2 = T.at(0.5, 0.02);
check("filled tile crops the top (head band no longer at the very top)", !(top2[0] > 150 && top2[1] < 90 && top2[2] < 90), JSON.stringify(top2));
check("…and edges are the photo itself", await T.t.locator(".cc-tile-blur").count() === 0);
fs.writeFileSync(`${dir}/tile-fill.png`, T.shot);

section("Website manager");
const ctx = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const m = await ctx.newPage();
await m.goto(BASE + "/website", { waitUntil: "networkidle" });
const tabs = m.getByRole("button", { name: /^Photos$/ });
if (await tabs.count()) await tabs.first().click();
const box = m.getByLabel("Show the whole women photo");
await box.waitFor({ timeout: 10000 }).catch(() => {});
check("Women tile has a 'Show the whole photo' checkbox, now unticked", await box.isVisible() && !(await box.isChecked()));
await box.check();
await m.waitForTimeout(2500);
content = (await o.get("/api/site/content")).json.content;
const saveBtn = m.getByRole("button", { name: /^Save/ });
if (content.categoryFit.women !== true && await saveBtn.count()) { await saveBtn.first().click(); await m.waitForTimeout(1500); content = (await o.get("/api/site/content")).json.content; }
check("ticking it saves", content.categoryFit.women === true, JSON.stringify(content.categoryFit));
await browser.close();
summary();
