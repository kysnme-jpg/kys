// Payout tab (staff consignor page + portal): what the consignor would get if
// everything in the store sells at today's prices; markdowns lower it right away.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
let r;

section("Setup");
r = await o.post("/api/consignors", { firstName: "Pay", lastName: "Estimate", email: "pay.estimate@qa.test", splitPercent: 50 });
const cid = r.json.id;
const mk = async (title, price) => (await o.post("/api/items", { title, price, consignorId: cid, type: "CONSIGNED" })).json;
const jacket = await mk("QA Leather Jacket", 150);
const dress = await mk("QA Wrap Dress", 40);
const sold = await mk("QA Sold Top", 30);
await o.patch(`/api/items/${sold.id}`, { status: "SOLD" });                     // $15 owed
await o.post(`/api/items/${dress.id}/fees`, { label: "Dry cleaning", amount: 8 });
r = await o.get(`/api/consignors/${cid}`);
check("new items remember their first price", r.json.items.every((i) => i.originalPrice === i.price), JSON.stringify(r.json.items.map((i) => [i.price, i.originalPrice])));

const browser = await chromium.launch();
const staff = await browser.newContext({ viewport: { width: 1300, height: 1000 } });
await staff.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const p = await staff.newPage();
const tabText = async () => { await p.goto(`${BASE}/consignors/${cid}`, { waitUntil: "networkidle" }); await p.getByRole("button", { name: "payout", exact: true }).click(); return p.getByRole("region", { name: "Payout estimate" }).innerText(); };

section("Staff consignor page");
let t = await tabText();
check("Payout tab and Payout history tab", await p.getByRole("button", { name: "Payout history" }).isVisible());
// Jacket $75 share + dress $20 − $8 = $87 in store; + $15 owed = $102.
check("in the store: $75 + ($20 − $8 charges) = $87.00", t.includes("$87.00"), t.slice(0, 300));
check("estimated total = $15 owed + $87 = $102.00", t.includes("$102.00"));
await p.screenshot({ path: `${process.env.SHOT_DIR || "/tmp"}/payout-tab.png`, fullPage: true });

section("Mark the jacket down to $75");
await o.patch(`/api/items/${jacket.id}`, { price: 75 });
t = await tabText();
check("jacket now $75, was $150, marked down", /\$150\.00[\s\S]*\$75\.00[\s\S]*Marked down/.test(t), t.slice(0, 500));
check("in the store drops to $37.50 + $12 = $49.50", t.includes("$49.50"));
check("estimated total drops to $64.50", t.includes("$64.50"));
await p.getByRole("button", { name: /^items/ }).click();
check("Items tab shows the old price crossed out", await p.getByText("$150.00").first().isVisible());

section("Portal");
r = await o.post(`/api/consignors/${cid}/portal-access`);
const tok = (await new Session("x").post("/api/portal/auth", { email: "pay.estimate@qa.test", password: r.json.tempPassword })).json?.token;
check("consignor can sign in", !!tok);
const portal = new Session("portal"); portal.bearer = tok;
r = await portal.get("/api/portal/me");
check("portal data includes first price and pending charges", r.json.items.some((i) => i.originalPrice === 150 && i.price === 75) && r.json.items.some((i) => i.fees?.[0]?.amount === 8), short(r));
const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
await c.addInitScript((tk) => { try { localStorage.setItem("portal_token", tk); } catch {} }, tok);
const q = await c.newPage();
await q.goto(`${BASE}/portal`, { waitUntil: "networkidle" });
const mustReset = await q.getByText(/new password|Set your password/i).count();
if (mustReset) { await portal.post("/api/portal/set-password", { password: "PayEstimate99" }); await q.reload({ waitUntil: "networkidle" }); }
await q.getByRole("button", { name: "Payout", exact: true }).click();
const pt = (await q.getByRole("region", { name: "Payout estimate" }).textContent()) || "";
check("portal Payout tab shows the same $64.50", pt.includes("$64.50") && pt.includes("You get"), pt.slice(0, 300));
await q.screenshot({ path: `${process.env.SHOT_DIR || "/tmp"}/payout-portal.png`, fullPage: true });
await browser.close();
summary();
