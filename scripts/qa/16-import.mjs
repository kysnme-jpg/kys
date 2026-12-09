// Import: items added to an existing consignor (matched by email) get short SKUs,
// that consignor's split, and stay off the website.
import { Session, check, section, summary, short } from "./lib.mjs";
import fs from "node:fs";
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
let r;

section("Import into an existing consignor");
r = await o.post("/api/consignors", { firstName: "Imp", lastName: "Orter", email: "importer.qa@example.com", splitPercent: 60 });
const cid = r.json.id;
const items = [
  { brand: "QA Brand", title: "QA Sequin Top", size: "XL", price: 45, description: "QA sequin" },
  { brand: "QA Brand", title: "QA Sequin Top", size: "XL", price: 45, description: "QA sequin (second one)" },
  { brand: "QA Brand", title: "QA Jeans", size: "12", price: 85 },
  { brand: "QA Brand", title: "QA No Price Dress", size: "XL", price: null },
];
r = await o.post("/api/import", { consignors: [{ firstName: "Imp", lastName: "Orter", email: "IMPORTER.QA@example.com", splitPercent: 50, items }] });
check("import runs", r.status === 200 && r.json.createdConsignors === 0 && r.json.createdItems === 4, short(r));
r = await o.get(`/api/items?consignorId=${cid}&limit=100`);
let mine = (r.json.items || r.json || []).filter((i) => i.consignorId === cid || i.consignor?.id === cid);
if (!mine.length) { r = await o.get(`/api/consignors/${cid}`); mine = r.json.items || []; }
check("all 4 items on the consignor (incl. two of the same top)", mine.length === 4, JSON.stringify(mine.map((i) => i.title)));
check("short SKUs like hand-entered items (8 characters)", mine.every((i) => /^[A-Z0-9]{8}$/.test(i.sku)), mine.map((i) => i.sku).join(","));
check("not on the website", mine.every((i) => i.listedOnline === false));
check("uses the consignor's own 60% split, not the file's", mine.every((i) => i.splitPercent === 60), mine.map((i) => i.splitPercent).join(","));
check("missing price comes in as $0 to fill in", mine.find((i) => i.title === "QA No Price Dress")?.price === 0);
r = await o.post("/api/import", { consignors: [{ email: "importer.qa@example.com", items }] });
check("importing the same file again adds nothing", r.json.createdItems === 0 && r.json.skippedItems === 4, short(r));
summary();
