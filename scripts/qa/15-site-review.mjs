// Website review fixes: contact info, shorter menu, hero headline, tidy shop
// filters, consignment terms, item titles, sharing/structured data, a11y.
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const anon = () => new Session("web");
const txt = (r) => (r.text || "").replace(/<!-- -->/g, "").replace(/&#x27;/g, "'");
let r;

section("Setup");
r = await o.patch("/api/store", { phone: "4438151047", email: "hello@classic.example" });
check("store phone & email saved", r.status === 200, short(r));
const content = (await o.get("/api/site/content")).json.content;
r = await o.put("/api/site/content", { content: { ...content,
  parking: "QA-PARKING Free street parking on Harford Road.",
  consignTerms: [{ label: "Your share", text: "QA-SHARE You receive 50% of the selling price." }, { label: "Empty one", text: "" }],
  google: { ...content.google, url: "https://www.google.com/search?q=old+default" },
} });
check("content saved", r.status === 200, short(r));
const cats = (await o.get("/api/categories")).json.categories;
const cat = (slug) => cats.find((c) => c.slug === slug).id;
const mk = (title, size, slug, extra = {}) => o.post("/api/items", { title, size, price: 40, categoryId: cat(slug), type: "OWNED", listedOnline: true, ...extra });
for (const [t, sz, sl] of [["QA Top A", "3xl", "women-tops"], ["QA Top B", "3XL", "women-tops"], ["QA Top C", "s", "women-tops"], ["QA Top D", "S", "women-tops"], ["QA Top E", "Xl", "women-tops"], ["QA Shirt", "M", "men-shirts"], ["QA Pumps", "8", "women-shoes-boots"]]) await mk(t, sz, sl);
r = await mk("D&G Dolce & Gabbana Snake-Print Blouse", "M", "women-tops", { brand: "D&G Dolce & Gabbana", description: "QA snake print" });
const dg = r.json?.item || r.json;

section("1. Phone, email, map & directions");
r = await anon().get("/");
check("phone shows in the header as a call link", r.text.includes('href="tel:4438151047"') && txt(r).includes("443-815-1047"));
check("footer has email and directions", r.text.includes('href="mailto:hello@classic.example"') && r.text.includes("google.com/maps/dir/"));
r = await anon().get("/contact");
check("Contact page is public", r.status === 200, String(r.status));
check("…with call, email, directions and a map", txt(r).includes("Call 443-815-1047") && r.text.includes("mailto:hello@classic.example") && r.text.includes("maps/dir/") && /<iframe[^>]+google\.com\/maps\?q=/.test(r.text));
check("…hours and the parking note", txt(r).includes("Wednesday") && txt(r).includes("QA-PARKING"));

r = await anon().get("/services");
check("Services booking has a tap-to-call line", txt(r).includes("Prefer to talk? Call us at") && r.text.includes('href="tel:4438151047"'));
r = await anon().get("/consign");
check("Consign page has a tap-to-call line", txt(r).includes("Questions about consigning? Call us at"));
r = await anon().get(`/item/${dg.id}`);
check("item pages offer a call next to the hold form", txt(r).includes("Or call the boutique at") && r.text.includes('href="tel:4438151047"'));
r = await anon().get("/about");
check("About page shows the number", r.text.includes('href="tel:4438151047"'));
r = await anon().get("/policies");
check("Policies page shows the number", txt(r).includes("443-815-1047"));

section("2. Shorter menu");
r = await anon().get("/");
const nav = /<nav class="cc-nav"[\s\S]*?<\/nav>/.exec(r.text)?.[0] || "";
const top = [...nav.matchAll(/<div class="cc-nav-item"><a [^>]*>([^<]+)/g)].map((m) => m[1]);
check("6 top-level links incl. Contact", JSON.stringify(top) === JSON.stringify(["Shop", "Consign", "Services", "Events", "About", "Contact"]), JSON.stringify(top));
check("Gallery, Testimonials & Sponsorship are under About", /About[\s\S]*href="\/gallery"[\s\S]*href="\/testimonials"[\s\S]*href="\/sponsorship"/.test(nav));

section("3. Hero headline");
const h1s = [...txt(r).matchAll(/<h1[^>]*>([^<]+)<\/h1>/g)].map((m) => m[1]);
check("the page's one h1 is the store's headline, in the hero", h1s.length === 1 && h1s[0] === "Classic style, consciously consigned.", JSON.stringify(h1s));
check("quotes no longer use the script font", !/cc-script cc-quote-text/.test(r.text));

section("6. Shop filters");
r = await anon().get("/shop");
const chips = (label) => { const g = new RegExp(`aria-label="${label} sizes"[\\s\\S]*?</div></div>`).exec(txt(r))?.[0] || ""; return [...g.matchAll(/class="cc-chip"[^>]*>([^<]+)</g)].map((m) => m[1]); };
check("women's sizes: one chip per size, in order", JSON.stringify(chips("Women's clothing")) === JSON.stringify(["S", "M", "XL", "3XL"]), JSON.stringify(chips("Women's clothing")));
check("men's and shoe sizes are separate groups", JSON.stringify(chips("Men's clothing")) === '["M"]' && JSON.stringify(chips("Women's shoes")) === '["8"]');
check("empty sections are hidden (no Sweaters)", !txt(r).includes(">Sweaters<") && /Tops \(\d+\)/.test(txt(r)));
r = await anon().get("/shop?size=3XL&sg=women");
check("3XL chip finds both '3xl' and '3XL'", txt(r).includes("QA Top A") && txt(r).includes("QA Top B") && !txt(r).includes("QA Top C"));
r = await anon().get("/shop?size=M&sg=men");
check("M in men's doesn't show women's M", txt(r).includes("QA Shirt") && !txt(r).includes("Snake-Print"));
check("sort changes without an Apply button", /<noscript><button[^>]*>Apply/.test(r.text));

section("7. Google link");
r = await anon().get("/testimonials");
// Live profile link when Google is connected (the QA stand-in), else the Maps profile — never the old search link.
check("Read on Google opens the business profile, not a search", /href="(https:\/\/maps\.google\.com\/\?cid=|https:\/\/www\.google\.com\/maps\/search\/)[^"]*"[^>]*>Read on Google/.test(r.text) && !r.text.includes("google.com/search?q=old+default"));

section("8. Consignment terms");
r = await anon().get("/consign");
check("Terms at a glance on the Consign page", txt(r).includes("Terms at a glance") && txt(r).includes("QA-SHARE"));
check("terms with no details are left out", !txt(r).includes("Empty one"));

section("9. Titles, sharing & Google business details");
r = await anon().get(`/item/${dg.id}`);
const title = /<title>([^<]+)<\/title>/.exec(r.text)?.[1] || "";
check("item title doesn't repeat the brand", title.replace(/&amp;/g, "&") === "D&G Dolce & Gabbana Snake-Print Blouse · Classic Consigns by KYS", title);
check("sharing preview tags", /<meta property="og:title" content="[^"]+\$40/.test(r.text) && r.text.includes('name="twitter:card" content="summary_large_image"'));
const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(r.text)?.[1] || "{}");
check("product details for Google (price, in stock)", ld["@type"] === "Product" && ld.offers?.price === "40.00" && /InStock/.test(ld.offers?.availability), JSON.stringify(ld).slice(0, 200));
r = await anon().get("/");
const biz = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(r.text)?.[1] || "{}");
check("local business details for Google (address, phone, hours)", biz["@type"] === "ClothingStore" && biz.telephone === "443-815-1047" && biz.openingHoursSpecification?.length === 2, JSON.stringify(biz).slice(0, 300));
check("home has sharing tags", r.text.includes('property="og:site_name" content="Classic Consigns by KYS"'));
r = await anon().get("/sitemap.xml");
check("Contact page in the sitemap", r.text.includes("/contact</loc>"));

section("4, 5, 10. Phone layout, pop-up, accessibility (browser)");
const browser = await chromium.launch();
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const p = await phone.newPage();
await p.goto(BASE + "/", { waitUntil: "networkidle" });
const menuBtn = p.getByRole("button", { name: "Open menu" });
check("phone menu is a real button, announced as closed", (await menuBtn.getAttribute("aria-expanded")) === "false");
await menuBtn.click();
check("…opens, announced as open", (await p.getByRole("button", { name: "Close menu" }).getAttribute("aria-expanded")) === "true" && await p.locator("#cc-menu-panel").getByRole("link", { name: "Contact" }).isVisible());
await p.keyboard.press("Escape");
check("…Escape closes it", await p.locator("#cc-menu-panel").isHidden());
const search = p.getByRole("button", { name: "Search the shop" });
await search.click();
check("search is a real button that opens a search box", (await search.getAttribute("aria-expanded")) === "true" && await p.getByRole("searchbox").isVisible());
await search.click();
const pause = p.getByRole("button", { name: "Pause announcements" });
await pause.click();
check("announcement bar has a pause button", (await p.getByRole("button", { name: "Play announcements" }).getAttribute("aria-pressed")) === "true");
await p.goto(BASE + "/shop", { waitUntil: "networkidle" });
const boxes = await p.locator(".cc-card").evaluateAll((els) => els.slice(0, 2).map((e) => e.getBoundingClientRect().top));
check("phones show two items per row", boxes.length === 2 && Math.abs(boxes[0] - boxes[1]) < 2, JSON.stringify(boxes));
check("phones: filters fold away so items come first", await p.locator(".cc-chip").first().isHidden());
await p.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + "/phone-shop.png" : "/tmp/phone-shop.png" });
await p.getByRole("button", { name: "Filters" }).click();
check("…the Filters button opens them", await p.locator(".cc-chip").first().isVisible());
await p.goto(BASE + "/", { waitUntil: "networkidle" });
await p.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + "/phone-home.png" : "/tmp/phone-home.png" });

// Pop-up: a fresh visitor who just lands sees no pop-up, even after 12 seconds.
const fresh = await browser.newContext({ viewport: { width: 390, height: 844 } });
const f = await fresh.newPage();
await f.goto(BASE + "/about", { waitUntil: "networkidle" });
await f.waitForTimeout(12000);
check("no pop-up in the first 12 seconds", (await f.getByRole("dialog").count()) === 0);
await f.mouse.wheel(0, 8000);
await f.waitForTimeout(6000);
check("…nor right after scrolling (needs 25 s on the site)", (await f.getByRole("dialog").count()) === 0);
await f.getByRole("dialog").waitFor({ timeout: 15000 }).catch(() => {});
check("…it appears once they've spent time and scrolled", (await f.getByRole("dialog").count()) === 1);

const desk = await browser.newContext({ viewport: { width: 1366, height: 900 } });
const d = await desk.newPage();
await d.goto(BASE + "/", { waitUntil: "networkidle" });
await d.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + "/desk-home.png" : "/tmp/desk-home.png" });
await d.locator(".cc-nav").getByRole("link", { name: "About", exact: true }).hover();
check("About menu opens on hover with Gallery", await d.locator(".cc-sub").getByRole("link", { name: "Gallery" }).isVisible());
await d.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + "/desk-menu.png" : "/tmp/desk-menu.png" });
await d.goto(BASE + "/contact", { waitUntil: "networkidle" });
await d.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + "/desk-contact.png" : "/tmp/desk-contact.png", fullPage: true });
await browser.close();
summary();
