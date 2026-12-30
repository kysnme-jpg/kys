// Unsubscribe links in email blasts, and the Customers "Show" filter.
// Run the app with EMAIL_DRY_RUN=1 (APP_LOG=<app log file> also checks the link
// is in the email). The signing secret must match the app's AUTH_SECRET.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createHmac } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const psql = (sql) => execFileSync("psql", ["-h", "127.0.0.1", "-p", "55440", "-U", "postgres", "-d", process.env.QA_DB || "qa", "-tAc", sql]).toString().trim();
const SECRET = process.env.AUTH_SECRET || "qa-secret-qa-secret-qa-secret-123";
const log = () => fs.readFileSync(process.env.APP_LOG || "/dev/null", "utf8");
let r;

const storeId = psql(`select id from "Store" order by "createdAt" limit 1`);
const tok = (e) => createHmac("sha256", SECRET).update(`unsub|${storeId}|${e.toLowerCase()}`).digest("base64url").slice(0, 32);
const link = (e, t = tok(e)) => `/unsubscribe?${new URLSearchParams({ s: storeId, e: e.toLowerCase(), t })}`;
const api = (e, t = tok(e)) => `/api/unsubscribe?${new URLSearchParams({ s: storeId, e: e.toLowerCase(), t })}`;
const post = (path, form) => fetch(BASE + path, { method: "POST", redirect: "manual", body: form ? new URLSearchParams(form) : undefined, headers: form ? { "content-type": "application/x-www-form-urlencoded" } : {} });

section("Setup");
const people = [
  { firstName: "Unsub", lastName: "Alpha", email: "unsub.alpha@ok.test" },
  { firstName: "Unsub", lastName: "Beta", email: "unsub.beta@ok.test" },
  { firstName: "Unsub", lastName: "Gamma", email: "Unsub.Gamma@ok.test" },
];
r = await o.post("/api/import", { customers: people });
check("customers imported", r.status === 200, short(r));
const before = (await o.get("/api/email/recipients?scope=ALL_CUSTOMERS")).json;

section("Blast emails carry an Unsubscribe link");
const mark = log().length;
r = await o.post("/api/email/send", { audienceScope: "ALL_CUSTOMERS", subject: "QA Unsub Blast 1", message: "Hello" });
check("blast sends", r.status === 200 && r.json.sent >= 3, short(r));
if (process.env.APP_LOG) check("email includes a signed unsubscribe link", /QA Unsub Blast 1.*unsubscribe=http\S+\/unsubscribe\?s=\S+&e=\S+&t=\S{32}/.test(log().slice(mark)), log().slice(mark).slice(-300));

section("Unsubscribe page and links");
r = await fetch(BASE + link("unsub.alpha@ok.test"));
let html = await r.text();
check("page opens without signing in", r.status === 200 && /unsub\.alpha@ok\.test/.test(html) && /Unsubscribe/.test(html), r.status);
check("page isn't indexed by search engines", /noindex/.test(html));
r = await fetch(BASE + link("unsub.alpha@ok.test", "x".repeat(32)));
check("a tampered link says it isn't valid", /doesn.t look right/i.test(await r.text()));
r = await post(api("unsub.beta@ok.test", tok("unsub.alpha@ok.test")));
check("can't unsubscribe someone else with your link", r.status === 400, r.status);

r = await post(api("unsub.alpha@ok.test"), { from: "page", action: "unsubscribe", s: storeId, e: "unsub.alpha@ok.test", t: tok("unsub.alpha@ok.test") });
check("page button unsubscribes and returns to the page", r.status === 303 && /\/unsubscribe\?.*done=unsubscribed/.test(r.headers.get("location") || ""), `${r.status} ${r.headers.get("location")}`);
html = await (await fetch(new URL(r.headers.get("location"), BASE))).text();
check("page confirms they're unsubscribed, with a way back", /unsubscribed/i.test(html) && /resubscribe|Keep me|Subscribe again/i.test(html));

r = await post(api("Unsub.Gamma@ok.test"));
check("mail app one-click unsubscribe works (mixed-case address)", r.status === 200 && (await r.json()).unsubscribed === true, r.status);
check("saved", psql(`select count(*) from "EmailUnsubscribe" where email in ('unsub.alpha@ok.test','unsub.gamma@ok.test')`) === "2");

section("Unsubscribed people are left out of blasts");
r = await o.get("/api/email/recipients?scope=ALL_CUSTOMERS");
check("count drops by 2 and says how many were left out", r.json.count === before.count - 2 && r.json.unsubscribed >= 2, JSON.stringify(r.json));
r = await o.post("/api/email/send", { audienceScope: "ALL_CUSTOMERS", subject: "QA Unsub Blast 2", message: "Hello again" });
const b2 = r.json.id;
check("second blast sends", r.status === 200, short(r));
check("…not to the unsubscribed people", psql(`select count(*) from "EmailBlastRecipient" where "blastId"='${b2}' and lower(email) in ('unsub.alpha@ok.test','unsub.gamma@ok.test')`) === "0");
check("…but still to Beta", psql(`select count(*) from "EmailBlastRecipient" where "blastId"='${b2}' and email='unsub.beta@ok.test'`) === "1");

section("Customers page: Show filter");
r = await o.get("/api/customers");
const cs = r.json.customers || r.json;
const alpha = cs.find((c) => c.email === "unsub.alpha@ok.test");
check("customer list says who unsubscribed", alpha?.unsubscribed === true && cs.find((c) => c.email === "unsub.beta@ok.test")?.unsubscribed === false, JSON.stringify(alpha));

section("Signing up on the website again re-subscribes");
r = await fetch(BASE + "/api/site/subscribe", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.31.0.1" }, body: JSON.stringify({ email: "Unsub.Alpha@ok.test", firstName: "Unsub", lastName: "Alpha", phone: "443-555-0131" }) });
check("sign-up works", r.status === 200, r.status);
check("Alpha is back on the list", psql(`select count(*) from "EmailUnsubscribe" where email='unsub.alpha@ok.test'`) === "0");
r = await o.get("/api/customers");
const alpha2 = (r.json.customers || r.json).find((c) => c.email === "unsub.alpha@ok.test");
check("and tagged Website sign-up", alpha2?.tags?.includes("Website sign-up") && alpha2.unsubscribed === false, JSON.stringify(alpha2));

section("Customers page in the browser");
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const page = await ctx.newPage();
await page.goto(BASE + "/customers");
const sel = page.getByLabel("Show customers");
await sel.waitFor();
await page.waitForFunction(() => [...document.querySelectorAll("option")].some((o) => /Website sign-up/.test(o.textContent)), null, { timeout: 15000 }).catch(() => {});
const opts = await sel.locator("option").allTextContents();
check("Show has All, Website sign-up and Unsubscribed", opts.some((t) => /^All customers/.test(t)) && opts.some((t) => /^Website sign-up \(\d+\)/.test(t)) && opts.some((t) => /^Unsubscribed from emails \(1\)/.test(t)), opts.join(" | "));
await sel.selectOption("__unsub");
await page.getByRole("heading", { name: /Unsubscribed from emails/ }).waitFor();
let body = await page.locator("main").innerText();
check("Unsubscribed view lists Gamma with the marker", /Unsub Gamma/.test(body) && /Unsubscribed from emails\n?/.test(body) && !/Unsub Beta/.test(body), body.slice(0, 400));
await sel.selectOption("Website sign-up");
await page.getByRole("heading", { name: /Website sign-up/ }).waitFor();
body = await page.locator("main").innerText();
check("Website sign-up view lists Alpha, not Beta", /Unsub Alpha/.test(body) && !/Unsub Beta/.test(body), body.slice(0, 400));
await page.getByRole("button", { name: "Show everyone" }).click();
await page.waitForTimeout(300);
check("Show everyone goes back", await sel.inputValue() === "all");
await browser.close();

summary();
