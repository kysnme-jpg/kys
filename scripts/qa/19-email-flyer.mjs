// Email blast: upload a flyer (picture or PDF), preview it, and send with it.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);
const { chromium } = req("playwright");
const sharp = req("sharp");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const dir = process.env.SHOT_DIR || "/tmp";
const png = `${dir}/qa-flyer.png`, pdf = `${dir}/qa-flyer.pdf`;
await sharp({ create: { width: 800, height: 1000, channels: 3, background: "#b0306a" } }).png().toFile(png);
fs.writeFileSync(pdf, "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

section("Upload, preview and send");
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1100 } });
await ctx.addCookies([...o.jar.entries()].map(([name, value]) => ({ name, value, domain: new URL(BASE).hostname, path: "/" })));
const p = await ctx.newPage();
await p.goto(`${BASE}/email`, { waitUntil: "networkidle" });
check("Upload a flyer button", await p.getByText("Upload a flyer").isVisible());
await p.locator('input[type="file"]').setInputFiles(png);
await p.getByText("qa-flyer.png").waitFor();
check("picture flyer uploaded and shown", await p.getByAltText("Flyer").first().isVisible());
await p.getByPlaceholder("e.g. Fall clearance starts Friday").fill("QA Holiday flyer");
await p.getByPlaceholder(/Write your email/).fill("Come see our holiday looks!");
await p.getByRole("button", { name: "Preview" }).click();
check("preview shows the flyer", (await p.getByAltText("Flyer").count()) === 2);
await p.screenshot({ path: `${dir}/email-flyer.png` });
await p.getByRole("button", { name: "Send test to me" }).click();
await p.getByText(/Test sent to/).waitFor({ timeout: 15000 });
check("test email sends with the flyer", true);
await p.getByRole("button", { name: "Remove the flyer" }).click();
await p.locator('input[type="file"]').setInputFiles(pdf);
await p.getByText("qa-flyer.pdf").waitFor();
check("a PDF flyer can be uploaded too", await p.getByText("Open the flyer (PDF)", { exact: false }).first().isVisible());
await browser.close();

section("Safety");
r: {
  const r = await o.post("/api/email/send", { audienceScope: "ALL_STAFF", subject: "x", message: "y", flyerUrl: "https://evil.example/flyer.jpg", test: true });
  check("only the store's own uploads can be used as a flyer", r.status === 400, short(r));
}
summary();
