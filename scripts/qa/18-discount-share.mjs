// Register discounts are shared with consignors (split on what the item sold for);
// loyalty points stay the store's; refunds take back exactly what was credited.
import { Session, check, section, summary, short } from "./lib.mjs";
import fs from "node:fs";
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const consignor = async (name, split) => (await o.post("/api/consignors", { firstName: name, lastName: "Discount", email: `${name.toLowerCase()}.disc@example.com`, splitPercent: split })).json;
const item = async (title, price, consignorId, type = "CONSIGNED") => (await o.post("/api/items", { title, price, type, ...(consignorId ? { consignorId } : {}) })).json;
const balance = async (id) => (await o.get(`/api/consignors/${id}`)).json.balance;
let r;

section("$150 item, $75 off, 50% split");
const a = await consignor("Asa", 50);
const jacket = await item("QA Leather Jacket", 150, a.id);
r = await o.post("/api/sales", { items: [{ itemId: jacket.id, price: 150 }], discountAmount: 75, paymentMethod: "CASH" });
check("sale goes through", r.status === 200 || r.status === 201, short(r));
check("consignor gets $37.50 (half of the $75 it sold for)", (await balance(a.id)) === 37.5, String(await balance(a.id)));
r = await o.get(`/api/consignors/${a.id}`);
check("ledger explains the discount", (r.json.ledgerEntries || []).some((e) => e.amount === 37.5 && /\$150\.00 less \$75\.00 discount, 50% split/.test(e.note)), JSON.stringify((r.json.ledgerEntries || []).map((e) => e.note)));

section("Discount shared across a mixed sale");
const b = await consignor("Bea", 50);
const top = await item("QA Silk Top", 100, b.id);
const storeScarf = await item("QA Store Scarf", 50, null, "OWNED");
r = await o.post("/api/sales", { items: [{ itemId: top.id, price: 100 }, { itemId: storeScarf.id, price: 50 }], discountAmount: 30, paymentMethod: "CASH" });
check("$30 off a $150 sale: the $100 top carries $20 of it → $40 to the consignor", (await balance(b.id)) === 40, String(await balance(b.id)));

section("Loyalty points aren't shared");
const c = await consignor("Cal", 50);
const dress = await item("QA Wrap Dress", 100, c.id);
r = await o.post("/api/sales", { items: [{ itemId: dress.id, price: 100 }], discountAmount: 30, pointsDiscount: 10, paymentMethod: "CASH" });
check("$20 register discount + $10 in points → split on $80 = $40", (await balance(c.id)) === 40, String(await balance(c.id)));

section("Refund");
r = await o.get(`/api/refunds?code=${jacket.sku}`);
check("refund preview takes back $37.50, not $75", r.json?.credit === 37.5, short(r));
r = await o.post("/api/refunds", { itemId: jacket.id, returnTo: "ACTIVE" });
check("after the refund the consignor is back to $0", r.status === 200 && (await balance(a.id)) === 0, `${r.status} ${await balance(a.id)}`);

section("No discount: unchanged");
const d = await consignor("Dee", 60);
const pants = await item("QA Pants", 40, d.id);
await o.post("/api/sales", { items: [{ itemId: pants.id, price: 40 }], paymentMethod: "CASH" });
check("full price, 60% split → $24", (await balance(d.id)) === 24);
summary();
