// Store Assistant: owners/managers ask questions; Claude answers by calling
// read-only lookups into this store's data. A stand-in for Claude's API (port
// 3098 — start the app with ANTHROPIC_API_KEY=qa ANTHROPIC_BASE_URL=http://127.0.0.1:3098)
// checks the request and calls the tools, so no real AI credits are used.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);

// ── Stand-in Claude API ──
const seen = [];
const server = http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
    const j = JSON.parse(body || "{}");
    seen.push({ path: req.url, beta: req.headers["anthropic-beta"] || "", body: j });
    const last = j.messages[j.messages.length - 1];
    const results = Array.isArray(last.content) ? last.content.filter((b) => b.type === "tool_result") : [];
    const msg = (content, stop) => ({ id: "msg_qa", type: "message", role: "assistant", model: j.model, content, stop_reason: stop, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 } });
    let out;
    if (results.length) {
      const text = results.map((r) => (typeof r.content === "string" ? r.content : r.content.map((c) => c.text).join(""))).join("\n");
      out = msg([{ type: "text", text: `Here's what I found:\n- **Data:** ${text.slice(0, 1500)}` }], "end_turn");
    } else {
      const q = String(typeof last.content === "string" ? last.content : last.content.map((c) => c.text || "").join(" ")).toLowerCase();
      const [name, input] = q.includes("owe") ? ["list_consignors", { owed_only: true, sort: "owed" }]
        : q.includes("assist") ? ["consignor_lookup", { name: "Assist Tester" }]
        : q.includes("60 days") ? ["find_items", { min_days_in_store: 0, sort: "oldest", limit: 5 }]
        : q.includes("sold") ? ["sales_report", { from: "2000-01-01", to: "2100-01-01", group_by: "consignor" }]
        : ["store_overview", {}];
      out = msg([{ type: "tool_use", id: "toolu_qa" + seen.length, name, input }], "tool_use");
    }
    res.writeHead(200, { "content-type": "application/json", "request-id": "req_qa" }); res.end(JSON.stringify(out));
  });
});
await new Promise((r) => server.listen(3098, "127.0.0.1", r));

section("Setup");
let r = await o.post("/api/consignors", { firstName: "Assist", lastName: "Tester", email: "assist.tester@qa.test", splitPercent: 50 });
const cid = r.json.id;
const it = (await o.post("/api/items", { title: "QA Assistant Blazer", price: 120, consignorId: cid, type: "CONSIGNED" })).json;
await o.patch(`/api/items/${it.id}`, { status: "SOLD" }); // $60 owed
await o.post("/api/items", { title: "QA Assistant Scarf", price: 30, consignorId: cid, type: "CONSIGNED" });
const ask = (s, q) => s.post("/api/assistant", { messages: [{ role: "user", content: q }] });

section("Permissions");
r = await new Session("anon").post("/api/assistant", { messages: [{ role: "user", content: "hi" }] });
check("not signed in → refused", r.status === 401 || r.status === 307 || r.status === 302, String(r.status));
r = await o.post("/api/staff/users", { name: "QA Associate", email: "qa.assoc.assistant@qa.test", role: "employee" });
const assoc = new Session("assoc");
const okLogin = r.json?.tempPassword ? await assoc.staffLogin("qa.assoc.assistant@qa.test", r.json.tempPassword) : false;
if (okLogin) { r = await ask(assoc, "Who do we owe money to?"); check("associates can't use it (owners & managers only)", r.status === 403, short(r)); }

section("Questions answered from the store's data");
const before = seen.length;
r = await ask(o, "Who do we owe money to?");
check("answers", r.status === 200 && typeof r.json?.reply === "string", short(r));
check("…using the store's real numbers (Assist Tester owed $60)", /Assist Tester/.test(r.json?.reply) && /"balanceOwed":60/.test(r.json?.reply), r.json?.reply?.slice(0, 300));
const first = seen[before];
check("asks Claude Opus 5.5 with the 7 read-only tools", first.body.model === "claude-opus-5-5" && first.body.tools.map((t) => t.name).sort().join(",") === "consignor_lookup,dropoff_appointments,find_items,list_consignors,sales_report,store_overview,website_requests", JSON.stringify(first.body.tools?.map((t) => t.name)));
check("…with refusal fallback turned on", first.beta.includes("server-side-fallback-2026-07-01") && first.body.fallbacks === "default", first.beta);
check("…and today's date in its instructions", JSON.stringify(first.body.system).includes("Today is 20"));
r = await ask(o, "How is Assist doing?");
check("consignor lookup: balance, items in store and payout estimate", /"balanceOwedNow":60/.test(r.json.reply) && /"itemsInStore":1/.test(r.json.reply) && /"estimatedPayoutIfAllSell":75/.test(r.json.reply), r.json.reply.slice(0, 400));
r = await ask(o, "Which items have been in the store over 60 days?");
check("inventory search returns items", /QA Assistant Scarf/.test(r.json.reply), r.json.reply.slice(0, 300));
r = await ask(o, "How's the store?");
check("store overview", /"itemsInStore":\d+/.test(r.json.reply) && /owedToConsignors/.test(r.json.reply));
const shoes = (await o.post("/api/items", { title: "QA Assistant Shoes", price: 80, consignorId: cid, type: "CONSIGNED" })).json;
await o.post("/api/sales", { items: [{ itemId: shoes.id, price: 80 }], discountAmount: 20, paymentMethod: "CASH" });
r = await ask(o, "What sold, by consignor?");
check("sales report by consignor: $80 item with $20 off → $60 sold, $30 to the consignor", /"key":"Assist Tester","items":1,"sales":60,"consignorEarned":30/.test(r.json.reply), r.json.reply.slice(0, 500));
r = await o.post("/api/assistant", { messages: [{ role: "assistant", content: "hi" }] });
check("bad conversations are refused", r.status === 400);

section("Chat page");
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const p = await ctx.newPage();
await p.goto(`${BASE}/assistant`, { waitUntil: "networkidle" });
check("suggested questions", await p.getByRole("button", { name: "Who do we owe money to?" }).isVisible());
await p.getByRole("button", { name: "Who do we owe money to?" }).click();
await p.getByText("Here's what I found:").waitFor({ timeout: 20000 });
check("asking shows the answer", await p.getByText(/Assist Tester/).first().isVisible());
await p.getByLabel("Ask the Store Assistant").fill("How is Assist doing?");
await p.keyboard.press("Enter");
await p.getByText("Here's what I found:").nth(1).waitFor({ timeout: 20000 });
check("follow-up question in the same chat", (await p.getByText("Here's what I found:").count()) === 2);
await p.screenshot({ path: `${process.env.SHOT_DIR || "/tmp"}/assistant.png`, fullPage: true });
await p.reload({ waitUntil: "networkidle" });
check("chat survives a page refresh", (await p.getByText("Here's what I found:").count()) === 2);
await p.getByRole("button", { name: "New chat" }).click();
check("New chat clears it", await p.getByRole("button", { name: "Who do we owe money to?" }).isVisible());
await browser.close();
server.close();
summary();
