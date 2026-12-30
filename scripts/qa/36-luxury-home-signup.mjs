// Shop → Luxury (by designer list), a calmer home page (no New arrivals grid; the
// Shop the boutique tiles come right after the intro), and sign-up needing
// first name, last name, email and phone.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const dir = process.env.SHOT_DIR || "/tmp";
const tag = Date.now() % 100000;
let r;

section("Setup: items on the website");
const mk = (title, brand, price) => o.post("/api/items", { title: `${title} ${tag}`, ...(brand ? { brand } : {}), price, type: "OWNED", listedOnline: true });
const chanel = (await mk("QA Boucle Jacket", "CHANEL", 900)).json;
const stjohn = (await mk("QA Knit Suit", "St. John", 300)).json;
const titled = (await mk("QA Gucci Horsebit Loafers", null, 250)).json;  // brand box empty, brand in the title
const spade = (await mk("QA Polka Dot Tote", "Kate Spade New York", 120)).json;
const plain = (await mk("QA Cotton Tee", "Old Navy", 12)).json;
const coach = (await mk("QA Coach Tabby Bag", "Coach", 350)).json;       // not on the designer list, but $300+
const coachLow = (await mk("QA Coach Wristlet", "Coach", 45)).json;
check("items made", [chanel, stjohn, titled, spade, plain].every((i) => i?.id), JSON.stringify(spade).slice(0, 120));

const shopText = async (qs) => (await (await fetch(`${BASE}/shop${qs}`)).text());

section("Shop → Luxury");
let html = await shopText("?collection=luxury");
check("Luxury page has the heading", /<h1[^>]*>Luxury<\/h1>/.test(html));
check("shows designer items (brand box, any capitals)", html.includes(`QA Boucle Jacket ${tag}`) && html.includes(`QA Knit Suit ${tag}`));
check("shows an item whose brand is only in the title", html.includes(`QA Gucci Horsebit Loafers ${tag}`));
check("leaves out non-luxury brands under $300", !html.includes(`QA Polka Dot Tote ${tag}`) && !html.includes(`QA Cotton Tee ${tag}`) && !html.includes(`QA Coach Wristlet ${tag}`));
check("includes any item priced $300 or more (a $350 Coach bag)", html.includes(`QA Coach Tabby Bag ${tag}`));
html = await shopText(`?collection=luxury&q=${encodeURIComponent("Knit Suit " + tag)}`);
check("search works inside Luxury", html.includes(`QA Knit Suit ${tag}`) && !html.includes(`QA Boucle Jacket ${tag}`));

let content = (await o.get("/api/site/content")).json.content;
check("default brand list includes Chanel and St. John; price rule $300", content.luxuryBrands.includes("Chanel") && content.luxuryBrands.includes("St. John") && content.luxuryMinPrice === 300);
r = await o.put("/api/site/content", { content: { ...content, luxuryBrands: [...content.luxuryBrands, "Kate Spade"] } });
check("owner can add a brand", r.status === 200, short(r));
html = await shopText("?collection=luxury");
check("…and its items show up under Luxury", html.includes(`QA Polka Dot Tote ${tag}`));
await o.put("/api/site/content", { content: { ...content, luxuryMinPrice: 0 } });
html = await shopText("?collection=luxury");
check("price rule off: the $350 Coach bag drops out", !html.includes(`QA Coach Tabby Bag ${tag}`) && html.includes(`QA Boucle Jacket ${tag}`));
await o.put("/api/site/content", { content: { ...content } });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

section("Shop menu");
await page.goto(BASE + "/shop", { waitUntil: "networkidle" });
const shopMenu = page.locator("header").getByRole("button", { name: /^Shop/ }).first();
if (await shopMenu.count()) await shopMenu.click().catch(() => {}); else await page.locator("header").getByRole("link", { name: /^Shop$/ }).first().hover();
await page.waitForTimeout(300);
const luxLinks = await page.locator(`header a[href="/shop?collection=luxury"]`).count();
check("header Shop menu has Luxury", luxLinks >= 1, String(luxLinks));
check("footer Shop list has Luxury", await page.locator(`footer a[href="/shop?collection=luxury"]`).count() === 1);
check("shop side panel links to Luxury", await page.locator(`main a[href="/shop?collection=luxury"]`).count() >= 1);

section("Home page");
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const h2s = await page.locator("main h2").allInnerTexts();
check("no New arrivals grid on the home page", !h2s.some((t) => /^New arrivals$/i.test(t.trim())) && (await page.locator("#cc-arrivals").count()) === 0, h2s.join(" | "));
const i1 = h2s.findIndex((t) => /Sustainable style/.test(t)), i2 = h2s.findIndex((t) => /Shop the boutique/.test(t));
check("Shop the boutique comes right after the intro", i1 >= 0 && i2 === i1 + 1, h2s.join(" | "));
check("New arrivals still reachable from the hero button", await page.getByRole("link", { name: /Shop new arrivals/ }).count() >= 1);
await page.locator("#cc-shop-tiles").scrollIntoViewIfNeeded();
await page.screenshot({ path: `${dir}/home-tiles.png` });

section("Sign-up needs a name, email and phone");
const form = page.locator("#cc-band-email").locator("xpath=ancestor::form");
await form.scrollIntoViewIfNeeded();
for (const id of ["first", "last", "email", "phone"]) check(`${id} box is required`, await page.locator(`#cc-band-${id}`).evaluate((el) => el.required));
await page.locator("#cc-band-email").fill(`signup.${tag}@example.com`);
await page.getByRole("button", { name: "Sign me up" }).click();
await page.waitForTimeout(500);
check("can't send with the name and phone empty", !(await page.locator(".cc-success").isVisible()));
await page.locator("#cc-band-first").fill("Wanda");
await page.locator("#cc-band-last").fill(`Walls${tag}`);
await page.locator("#cc-band-phone").fill("301-466-0700");
await form.screenshot({ path: `${dir}/signup-form.png` });
await page.getByRole("button", { name: "Sign me up" }).click();
await page.locator(".cc-success").waitFor({ timeout: 10000 });
check("sign-up succeeds", await page.locator(".cc-success").isVisible());
const list = (await o.get(`/api/customers`)).json.customers;
const c = list.find((x) => x.email === `signup.${tag}@example.com`);
check("customer saved with first name, last name and phone", c?.firstName === "Wanda" && c?.lastName === `Walls${tag}` && /301.?466.?0700/.test(c?.phone || ""), JSON.stringify(c));
check("tagged Website sign-up, not texts (box unticked)", c?.tags?.includes("Website sign-up") && !c.tags.includes("Website texts"), JSON.stringify(c?.tags));

const anon = new Session("anon");
r = await anon.post("/api/site/subscribe", { email: `x.${tag}@example.com`, firstName: "X", lastName: "Y", phone: "12" }, { "x-forwarded-for": "10.36.0.2" });
check("a phone number that can't work is refused", r.status === 400 && /phone/i.test(r.json?.error || ""), short(r));
r = await anon.post("/api/site/subscribe", { email: `x.${tag}@example.com`, firstName: " ", lastName: "Y", phone: "443-555-0199" }, { "x-forwarded-for": "10.36.0.2" });
check("a blank name is refused", r.status === 400 && /first name/i.test(r.json?.error || ""), short(r));
await browser.close();
summary();
