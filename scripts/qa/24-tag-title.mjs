// KYS tags: the title always shows, even with a long consignor name (Avery 95316).
import { Session, check, section, summary, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const dir = process.env.SHOT_DIR || "/tmp";

section("Setup: long consignor name like on the reported tag");
let r = await o.post("/api/consignors", { firstName: "Mahogany", lastName: "Artistnation www.MahoganyArtistnation.com", splitPercent: 50 });
const cid = r.json.id;
const item = (await o.post("/api/items", { title: "Rose Gold Sequin Maxi Skirt Column Gown", brand: "LuLu's", size: "M", price: 28, consignorId: cid, type: "CONSIGNED" })).json;
check("item created", !!item?.id);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1300, height: 1000 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
// Capture the printed document (printing happens in a hidden frame added to the page).
const watchPrint = (p) => p.evaluate(() => {
  const orig = document.body.appendChild.bind(document.body);
  document.body.appendChild = (n) => { const r = orig(n); if (n.tagName === "IFRAME") queueMicrotask(() => { try { window.__printed = n.contentDocument.documentElement.outerHTML; } catch {} }); return r; };
});

for (const [label, layout] of [["Avery pre-punched sheet", null], ["single tag", "single"]]) {
  const p = await ctx.newPage();
  await p.goto(`${BASE}/consignors/${cid}`, { waitUntil: "networkidle" });
  await p.evaluate((l) => { if (l) localStorage.setItem("kysTag.sheet", JSON.stringify({ sheet: l, holeSpace: false })); else localStorage.removeItem("kysTag.sheet"); }, layout);
  await p.reload({ waitUntil: "networkidle" });
  p.on("dialog", (d) => d.dismiss());
  await watchPrint(p);
  await p.getByRole("button", { name: /Print KYS Tag/ }).first().click();
  // Avery sheets first ask which spot to start at; pick spot 1 and print.
  await p.locator("[data-print]").click({ timeout: 4000 }).catch(() => {});
  await p.waitForFunction(() => !!window.__printed, null, { timeout: 15000 });
  const html = await p.evaluate(() => window.__printed);
  const q = await browser.newPage({ viewport: { width: 816, height: 1056 } });
  await q.setContent(html, { waitUntil: "load" });
  const m = await q.evaluate(() => {
    const tag = document.querySelector(".kys-tag"); const t = tag.getBoundingClientRect();
    const box = (sel) => { const e = tag.querySelector(sel); return e ? e.getBoundingClientRect() : null; };
    const d = box(".kt-desc"), code = box(".kt-code"), cons = box(".kt-cons");
    return { hole: tag.classList.contains("hole"), descH: d?.height ?? 0, descText: tag.querySelector(".kt-desc")?.textContent, codeBottom: code.bottom, tagBottom: t.bottom, consLines: cons ? Math.round(cons.height / (parseFloat(getComputedStyle(tag.querySelector(".kt-cons")).lineHeight) || 9)) : 0 };
  });
  check(`${label}: title shows on the tag`, m.descH >= 7 && m.descText.includes("Rose Gold Sequin"), JSON.stringify(m));
  check(`${label}: SKU under the barcode isn't cut off`, m.codeBottom <= m.tagBottom + 0.5, JSON.stringify(m));
  check(`${label}: long consignor name kept to 2 lines`, m.consLines <= 2, JSON.stringify(m));
  const tagEl = q.locator(".kys-tag").first();
  await tagEl.screenshot({ path: `${dir}/tag-${layout || "avery"}.png` });
  await q.close(); await p.close();
}
await browser.close();
summary();
