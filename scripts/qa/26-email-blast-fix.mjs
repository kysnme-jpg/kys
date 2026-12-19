// Email blast: bad addresses can't block everyone else; each person's result is
// recorded; Email check lists what to fix; re-send reaches only those who missed
// it; and an older blast can be checked with the email service and re-sent.
// Run the app with EMAIL_DRY_RUN=1 and QA_LEGACY_RECEIVED=old1@ok.test,old2@ok.test
// (in dry-run, addresses ending @fail.test are "rejected by the email service").
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const psql = (sql) => execFileSync("psql", ["-h", "127.0.0.1", "-p", "55440", "-U", "postgres", "-d", process.env.QA_DB || "qa", "-tAc", sql]).toString().trim();
let r;

section("Setup: customers with good, broken and missing emails");
const good = Array.from({ length: 12 }, (_, i) => ({ firstName: "Good", lastName: `Customer${i}`, email: `good${i}@ok.test` }));
const bad = [
  { firstName: "Typo", lastName: "Jane", email: "jane@gmial.com" },
  { firstName: "Two", lastName: "Boxes", email: "two@ok.test; three@ok.test" },
  { firstName: "Has", lastName: "Space", email: "has space@ok.test" },
  { firstName: "No", lastName: "At", email: "noat.ok.test" },
  { firstName: "Rejected", lastName: "Bythem", email: "someone@fail.test" },
  { firstName: "No", lastName: "Email", email: null },
  { firstName: "Old", lastName: "One", email: "old1@ok.test" },
  { firstName: "Old", lastName: "Two", email: "old2@ok.test" },
];
r = await o.post("/api/import", { customers: [...good, ...bad] });
check("customers imported", r.status === 200 && r.json.createdCustomers === good.length + bad.length, short(r));
const total = Number((await o.get("/api/email/recipients?scope=ALL_CUSTOMERS")).json.count);

section("Email check");
r = await o.get("/api/email/check?scope=ALL_CUSTOMERS");
const probs = r.json.problems || [];
const by = (e) => probs.find((p) => p.email === e);
check("finds the typo and suggests the fix", by("jane@gmial.com")?.suggestion === "jane@gmail.com", JSON.stringify(probs));
check("finds two addresses in one box, a space, and a missing @", !!by("two@ok.test; three@ok.test") && !!by("has space@ok.test") && !!by("noat.ok.test"));
check("counts customers with no email", r.json.noEmail.customers >= 1, JSON.stringify(r.json.noEmail));
check("each problem links to the right customer", by("jane@gmial.com")?.kind === "customer" && !!by("jane@gmial.com")?.id);

section("Sending: bad addresses don't block anyone else");
r = await o.post("/api/email/send", { audienceScope: "ALL_CUSTOMERS", subject: "QA Holiday Sale", message: "Come in!" });
check("send works", r.status === 200, short(r));
check(`everyone with a good address got it (${total - 4} of ${total})`, r.json.sent === total - 4, JSON.stringify(r.json));
check("3 bad addresses skipped, 1 rejected by the service — with reasons", r.json.invalid === 3 && r.json.failed === 1 && r.json.reasons.length >= 2, JSON.stringify(r.json.reasons));
const blastId = r.json.id;
r = await o.get("/api/email/blasts");
const listed = r.json.blasts.find((b) => b.id === blastId);
check("Recent blasts shows the true numbers", listed?.sent === total - 4 && listed?.failed === 1 && listed?.invalid === 3, JSON.stringify(listed));
r = await o.get(`/api/email/blasts/${blastId}`);
check("Details list who didn't get it and why", r.json.notSent.length === 4 && r.json.notSent.some((n) => n.email === "jane@gmial.com" && /gmail\.com/.test(n.reason)), JSON.stringify(r.json.notSent));
check("4 still haven't got it", r.json.stillMissing === 4, String(r.json.stillMissing));

section("Fix the typo, send again to just the people who missed it");
const janeId = (await o.get("/api/email/check?scope=ALL_CUSTOMERS")).json.problems.find((p) => p.email === "jane@gmial.com").id;
r = await o.patch(`/api/customers/${janeId}`, { email: "jane@gmail.com" });
check("typo fixed", r.status === 200, short(r));
r = await o.post(`/api/email/blasts/${blastId}/resend`);
check("re-send goes only to people who missed it: Jane now gets it", r.status === 200 && r.json.sent === 1 && r.json.total === 4, JSON.stringify(r.json));
const again = psql(`select count(*) from "EmailBlastRecipient" where "blastId"='${r.json.id}' and email like 'good%'`);
check("…and nobody gets it twice", again === "0", again);
r = await o.get(`/api/email/blasts/${blastId}`);
check("3 still missing (the ones that need fixing)", r.json.stillMissing === 3 && r.json.gotItSoFar === total - 3, JSON.stringify({ m: r.json.stillMissing, g: r.json.gotItSoFar }));

section("An older blast (before records): check who got it, send to the rest");
const logId = "qalegacy" + Date.now();
psql(`insert into "EmailLog"(id,"storeId","to",type,subject,status,"createdAt") values ('${logId}',(select id from "Store" limit 1),'164 recipients — All customers','BROADCAST','7 Days to Go!!! (with flyer)','SENT',now() - interval '6 days')`);
r = await o.get(`/api/email/legacy/${logId}`);
check("asks the email service who got it", r.status === 200 && r.json.receivedCount === 2 && r.json.subject === "7 Days to Go!!!", short(r));
r = await o.post("/api/email/recipients", { scope: "ALL_CUSTOMERS", excludeEmails: ["old1@ok.test", "old2@ok.test"] });
check("count leaves them out", r.json.count === total - 2 && r.json.leftOut === 2, JSON.stringify(r.json));
r = await o.post("/api/email/send", { audienceScope: "ALL_CUSTOMERS", subject: "7 Days to Go!!!", message: "See you soon", excludeEmails: ["old1@ok.test", "old2@ok.test"] });
const sentTo = psql(`select count(*) from "EmailBlastRecipient" where "blastId"='${r.json.id}' and email in ('old1@ok.test','old2@ok.test')`);
check("the 2 who already got it are left out", r.status === 200 && sentTo === "0", sentTo + " " + short(r));

section("On the page");
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1100 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const p = await ctx.newPage();
await p.goto(`${BASE}/email`, { waitUntil: "networkidle" });
await p.getByRole("button", { name: /All customers/ }).first().click();
await p.getByText(/Email check:/).waitFor();
check("Email check shows on the page", await p.getByText(/addresses? looks? wrong/).first().waitFor({ timeout: 10000 }).then(() => true, () => false));
await p.getByText(/Email check:/).click();
check("…the list with a suggestion and a Fix link", await p.getByText("did you mean", { exact: false }).first().isVisible() && await p.getByRole("link", { name: "Fix" }).first().isVisible());
check("Recent blasts shows 'Some missed'", await p.getByText("Some missed").first().isVisible());
await p.getByRole("button", { name: /Check who got it/ }).first().click();
await p.getByText(/The email service says/).waitFor();
await p.getByRole("button", { name: /Send it to the people who missed it/ }).first().click();
check("composer switches to 'leaving out the 2 who already got it'", await p.getByText(/Leaving out the/).isVisible() && (await p.getByPlaceholder("e.g. Fall clearance starts Friday").inputValue()) === "7 Days to Go!!!");
await p.waitForTimeout(800);
check("…and the count drops by 2", await p.getByText(new RegExp(`${total - 2} people will receive this`)).isVisible());
await p.screenshot({ path: `${process.env.SHOT_DIR || "/tmp"}/email-fix.png`, fullPage: true });
await browser.close();
summary();
