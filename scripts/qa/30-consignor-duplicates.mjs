// Adding a consignor who's already here warns first; a duplicate with nothing
// on it can be deleted even after its page was opened.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
let r;

section("Duplicate warning (API)");
r = await o.post("/api/consignors", { firstName: "Lisa", lastName: "Hornex", email: "lisa.dup@example.com", phone: "4435550199", splitPercent: 50 });
const orig = r.json.id;
await o.post("/api/items", { title: "QA Dup Item", price: 20, consignorId: orig, type: "CONSIGNED" });
r = await o.post("/api/consignors", { firstName: "Lisa", lastName: "Hornex", email: "LISA.DUP@example.com", splitPercent: 50 });
check("same name + email → warned, not created", r.status === 409 && r.json.duplicates?.[0]?.id === orig && r.json.duplicates[0].same.includes("email") && r.json.duplicates[0].items === 1, short(r));
r = await o.post("/api/consignors", { firstName: "Someone", lastName: "Else", phone: "(443) 555-0199", splitPercent: 50 });
check("same phone (typed differently) → warned", r.status === 409 && r.json.duplicates[0].same.includes("phone"), short(r));
r = await o.post("/api/consignors", { firstName: "Lisa", lastName: "Hornex", email: "lisa.dup@example.com", splitPercent: 50, allowDuplicate: true });
check("Add anyway creates it", r.status === 201, short(r));
const dup = r.json.id;
r = await o.post("/api/consignors", { firstName: "Brand", lastName: "Newperson", email: "brand.new@example.com", splitPercent: 50 });
check("a new person is added without a warning", r.status === 201, short(r));

section("Deleting the duplicate");
await o.get(`/api/consignors/${dup}/messages`).catch(() => null);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1300, height: 1000 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const p = await ctx.newPage();
await p.goto(`${BASE}/consignors/${dup}`, { waitUntil: "networkidle" });           // opening the page sets up a (empty) conversation
await p.getByRole("button", { name: /^messages/i }).click().catch(() => {});
await p.waitForTimeout(800);
r = await o.del(`/api/consignors/${orig}`);
check("the real one (with items) can't be deleted — says why", r.status === 409 && /1 item/.test(r.json.error), short(r));
r = await o.del(`/api/consignors/${dup}`);
check("the empty duplicate deletes, even after its page was opened", r.status === 200, short(r));
r = await o.get(`/api/consignors/${dup}`);
check("…and it's gone", r.status === 404);

section("Add Consignor page");
await p.goto(`${BASE}/consignors/new`, { waitUntil: "networkidle" });
const inputs = p.locator("form input");
await inputs.nth(0).fill("Lisa"); await inputs.nth(1).fill("Hornex");
await p.locator('form input[type="email"]').fill("lisa.dup@example.com");
await p.locator('form button[type="submit"]').click();
await p.getByText("Possible duplicate").waitFor({ timeout: 10000 });
check("pop-up shows the existing consignor with an Open link", await p.getByRole("link", { name: "Open Lisa Hornex" }).isVisible() && await p.getByText(/Same .*email/).isVisible());
await p.screenshot({ path: `${process.env.SHOT_DIR || "/tmp"}/dup-warning.png` });
await p.getByRole("button", { name: "Go back" }).click();
check("Go back keeps the form, nothing added", await p.locator('form input[type="email"]').inputValue() === "lisa.dup@example.com");
await browser.close();
summary();
