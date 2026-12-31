// Website section "Suits" is now "Suits & Blazers" (same links; the migration
// renames an existing store's categories).
import { Session, check, section, summary, short, BASE } from "./lib.mjs";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const psql = (sql) => execFileSync("psql", ["-h", "127.0.0.1", "-p", "55440", "-U", "postgres", "-d", process.env.QA_DB || "qa", "-tAc", sql]).toString().trim();
const sql = fs.readFileSync(new URL("../../prisma/migrations/20261231120000_suits_and_blazers/migration.sql", import.meta.url), "utf8");

section("Migration renames an existing store's sections");
await o.get("/api/site/content"); // makes sure the website sections exist
psql(`UPDATE "Category" SET name = 'Women''s Suits' WHERE slug = 'women-suits'; UPDATE "Category" SET name = 'Men''s Suits' WHERE slug = 'men-suits';`);
psql(sql);
check("Women's Suits → Women's Suits & Blazers", psql(`select name from "Category" where slug='women-suits'`) === "Women's Suits & Blazers");
check("Men's Suits → Men's Suits & Blazers", psql(`select name from "Category" where slug='men-suits'`) === "Men's Suits & Blazers");
psql(`UPDATE "Category" SET name = 'Men''s Tailoring' WHERE slug = 'men-suits'`);
psql(sql);
check("a name the store changed itself is left alone", psql(`select name from "Category" where slug='men-suits'`) === "Men's Tailoring");
psql(`UPDATE "Category" SET name = 'Men''s Suits & Blazers' WHERE slug = 'men-suits'`);

section("Website");
const cats = (await o.get("/api/categories")).json.categories;
const ws = cats.find((c) => c.slug === "women-suits");
const item = (await o.post("/api/items", { title: `QA Navy Blazer ${Date.now() % 100000}`, brand: "Talbots", price: 40, type: "OWNED", listedOnline: true, categoryId: ws.id })).json;
check("item made", !!item.id, JSON.stringify(item).slice(0, 120));
let html = await (await fetch(`${BASE}/shop?dept=women`)).text();
check("shop side panel says Suits & Blazers", /Suits &amp; Blazers(<!-- -->)? \(\d+\)/.test(html));
html = await (await fetch(`${BASE}/shop?cat=women-suits`)).text();
check("same link still works, heading updated", /Women&#x27;s Suits &amp; Blazers|Women's Suits &amp; Blazers/.test(html) && html.includes(item.title), html.match(/<h1[^>]*>[^<]*<\/h1>/)?.[0]);
html = await (await fetch(`${BASE}/`)).text();
check("home page tiles say Suits & Blazers", (html.match(/Suits &amp; Blazers/g) || []).length >= 2);
summary();
