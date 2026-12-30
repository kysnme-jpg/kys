// Phone numbers are saved as 443-815-1047, from every screen.
import { Session, check, section, summary, short } from "./lib.mjs";
import fs from "node:fs";
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
let r;

section("New numbers get dashes");
r = await o.post("/api/customers", { firstName: "Phone", lastName: "Plain", phone: "4438151047" });
const cust = r.json?.customer || r.json;
check("customer typed as 4438151047 → 443-815-1047", cust?.phone === "443-815-1047", short(r));
r = await o.patch(`/api/customers/${cust.id}`, { phone: "(410) 555 0199" });
r = await o.get(`/api/customers/${cust.id}`);
check("editing to (410) 555 0199 → 410-555-0199", (r.json?.customer || r.json)?.phone === "410-555-0199", short(r));
r = await o.patch(`/api/consignors/${state.cid}`, { phone: "+1 443 555 0123" });
r = await o.get(`/api/consignors/${state.cid}`);
check("consignor +1 443 555 0123 → 443-555-0123", r.json?.phone === "443-555-0123", JSON.stringify(r.json?.phone));
r = await o.post("/api/customers", { firstName: "Phone", lastName: "Intl", phone: "+44 20 7946 0958" });
check("international numbers stay as typed", (r.json?.customer || r.json)?.phone === "+44 20 7946 0958", short(r));

section("Kiosk still recognises returning customers");
r = await new Session("kiosk").post("/api/checkin", { firstName: "Phone", phone: "4105550199" });
check("signing in with the number typed without dashes finds the same customer", r.status === 200 && r.json?.returning === true, short(r));
r = await o.get("/api/customers?search=Phone");
const list = r.json?.customers || r.json || [];
check("…without creating a duplicate", list.filter((c) => c.phone === "410-555-0199").length === 1, JSON.stringify(list.map((c) => c.phone)));
r = await new Session("kiosk").post("/api/checkin", { firstName: "Brand", lastName: "New", phone: "443 555 0177" });
r = await o.get("/api/customers?search=Brand");
check("a new kiosk sign-in is saved with dashes", (r.json?.customers || r.json || []).some((c) => c.phone === "443-555-0177"));

section("Website forms");
r = await new Session("web").post("/api/site/subscribe", { email: "phone.fan@example.com", firstName: "Phone", lastName: "Fan", textOptIn: true, phone: "4435550166" });
r = await o.get("/api/customers?search=phone.fan");
check("text sign-up number saved with dashes", (r.json?.customers || r.json || []).some((c) => c.phone === "443-555-0166"), short(r));
summary();
