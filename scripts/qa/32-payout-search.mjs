// Payouts page: search box and filters on Pending Balances and Payout History.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
let r;

section("Setup: three consignors with balances, two payouts");
const mkC = async (firstName, price, extra = {}) => {
  const c = (await o.post("/api/consignors", { firstName, lastName: "Payfilter", splitPercent: 50, allowDuplicate: true, ...extra })).json;
  const it = (await o.post("/api/items", { title: `QA ${firstName} item`, price, consignorId: c.id, type: "CONSIGNED" })).json;
  await o.patch(`/api/items/${it.id}`, { status: "SOLD" });
  return c;
};
const amy = await mkC("Amy", 140, { email: "amy.payfilter@qa.test" }); // $70 owed
const bob = await mkC("Bob", 60, { phone: "410-555-0199" });           // $30 owed
const zed = await mkC("Zed", 20);                                      // $10 owed
r = await o.post("/api/payouts", { consignorId: amy.id, amount: 10, method: "CHECK", checkNumber: "7777" });
check("check payout to Amy", r.status === 201, short(r));
r = await o.post("/api/payouts", { consignorId: bob.id, amount: 5, method: "ZELLE" });
check("Zelle payout to Bob", r.status === 201, short(r));
// Amy $60, Bob $25, Zed $10 left.

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const p = await ctx.newPage();
await p.goto(`${BASE}/payouts`, { waitUntil: "networkidle" });
const rows = async () => (await p.locator("tbody tr").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
const search = p.getByLabel("Search payouts");

section("Pending Balances");
await search.fill("payfilter");
let rs = await rows();
check("search by name finds the three", rs.length === 3 && rs.every((t) => /Payfilter/.test(t)), rs.join(" | "));
check("sorted by last name, then first (Amy, Bob, Zed)", /Amy/.test(rs[0]) && /Bob/.test(rs[1]) && /Zed/.test(rs[2]), rs.join(" | "));
check("shows the count and total of what's shown", /Showing 3 of \d+ · \$95\.00 owed/.test(await p.locator("main").innerText()));
await p.getByLabel("Sort").selectOption("high");
rs = await rows();
check("sort by balance high → low", /Amy.*\$60\.00/.test(rs[0]) && /Zed.*\$10\.00/.test(rs[2]), rs.join(" | "));
await p.getByLabel("Filter balances").selectOption("min25");
rs = await rows();
check("$25 or more: Amy and Bob only", rs.length === 2 && !rs.some((t) => /Zed/.test(t)), rs.join(" | "));
await p.locator("thead input[type=checkbox]").check();
check("select-all ticks only the people shown", await p.getByRole("button", { name: /Pay 2 Consignors \(\$85\.00\)/ }).isVisible());
await p.getByLabel("Filter balances").selectOption("all");
check("changing a filter clears the ticks", !(await p.getByRole("button", { name: /Pay \d+ Consignors/ }).isVisible()));
await search.fill("410-555-0199");
rs = await rows();
check("search by phone finds Bob", rs.length === 1 && /Bob/.test(rs[0]), rs.join(" | "));
await search.fill("amy.payfilter@");
rs = await rows();
check("search by email finds Amy", rs.length === 1 && /Amy/.test(rs[0]), rs.join(" | "));
await search.fill("nobody-like-this");
check("no match shows a message with Clear", /No one matches/.test(await p.locator("tbody").innerText()));
await p.getByRole("button", { name: "Clear", exact: true }).click();
check("Clear empties the search", await search.inputValue() === "");
await p.screenshot({ path: `${process.env.SHOT_DIR || "/tmp"}/payout-search.png` });

section("Payout History");
await p.getByRole("button", { name: "Payout History" }).click();
await search.fill("7777");
rs = await rows();
check("search by check number", rs.length === 1 && /Amy Payfilter.*\$10\.00.*Check #7777/.test(rs[0]), rs.join(" | "));
await search.fill("payfilter");
await p.getByLabel("Filter by method").selectOption("ZELLE");
rs = await rows();
check("method filter: Zelle → Bob", rs.length === 1 && /Bob.*Zelle/.test(rs[0]), rs.join(" | "));
await p.getByLabel("Filter by method").selectOption("all");
await p.getByLabel("Filter by date").selectOption("last-year");
check("date filter: nothing last year", /No payouts match/.test(await p.locator("tbody").innerText()));
await p.getByLabel("Filter by date").selectOption("this-month");
rs = await rows();
check("this month: both, with a total", rs.length === 2 && /Showing 2 of \d+ payouts · \$15\.00 paid/.test(await p.locator("main").innerText()), rs.join(" | "));
await browser.close();
summary();
