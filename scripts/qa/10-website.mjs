// The public website: pages, shop, item pages, sign-up, requests, gallery and
// the staff Website manager. Needs EMAIL_DRY_RUN=1 (no real emails/texts).
import { BASE, Session, check, section, summary, short } from "./lib.mjs";
import fs from "node:fs";
import http from "node:http";

// A stand-in for Google Places, used when the app runs with
// GOOGLE_PLACES_API_KEY=qa and GOOGLE_PLACES_BASE=http://127.0.0.1:3099.
const googleMock = http.createServer((req, res) => {
  res.setHeader("content-type", "application/json");
  if (req.url.includes("searchText")) return res.end(JSON.stringify({ places: [{ id: "QA_PLACE" }] }));
  res.end(JSON.stringify({ rating: 4.9, userRatingCount: 131, googleMapsUri: "https://maps.google.com/?cid=qa",
    reviews: [{ rating: 5, text: { text: "QA-GOOGLE-REVIEW Wonderful boutique and kind staff." }, relativePublishTimeDescription: "a week ago", authorAttribution: { displayName: "Gina G." } }] }));
}).listen(3099);
const state = JSON.parse(fs.readFileSync(new URL("./state.json", import.meta.url)));
const o = new Session("o"); o.jar = new Map(state.ownerJar);
const anon = () => new Session("anon");
const cid = state.cid;
let r;
// React marks joins between text pieces with <!-- --> in server HTML; ignore them.
const txt = (res) => (res.text || "").replace(/<!-- -->/g, "");

const upload = async (bytes, type, name, kind) => {
  const fd = new FormData();
  fd.append("file", new Blob([bytes], { type }), name);
  if (kind) fd.append("kind", kind);
  const res = await fetch(BASE + "/api/upload", { method: "POST", body: fd, headers: { cookie: o.cookieHeader() } });
  return { status: res.status, json: await res.json().catch(() => null) };
};
// A 1×1 PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

section("Public pages");
r = await anon().get("/");
check("home page is public (no login redirect)", r.status === 200 && /Classic style, consciously consigned/.test(r.text), short(r));
check("home shows the hours", /11 am – 7 pm/.test(r.text) && /12 pm – 5 pm/.test(r.text));
check("home shows the Google rating badge", /4\.9 on Google · 1(28|31) reviews/.test(txt(r)));
for (const p of ["/shop", "/about", "/services", "/consign", "/events", "/gallery", "/policies", "/robots.txt", "/sitemap.xml"]) {
  r = await anon().get(p);
  check(`${p} loads publicly`, r.status === 200, short(r));
}
r = await anon().get("/about");
check("About page carries the bio", /Kimberly Y\. Stokes/.test(r.text) && /7214 Harford Road/.test(r.text));
r = await o.get("/");
check("signed-in staff going to / land on the dashboard", [302, 303, 307, 308].includes(r.status) && /\/home/.test(r.headers.get("location") || ""), short(r));
r = await o.get("/?site=1");
check("…and /?site=1 previews the website", r.status === 200 && /consciously consigned/.test(r.text));
r = await anon().get("/website");
check("the Website manager needs a staff login", [302, 303, 307, 308].includes(r.status), short(r));
r = await anon().get("/api/site/content");
check("the content API needs a staff login", [401, 307].includes(r.status), short(r));

section("Website manager content");
r = await o.get("/api/site/content");
check("loads with defaults", r.status === 200 && r.json?.content?.hours?.length === 3 && r.json.canEdit === true, short(r));
const content = r.json.content;
const cats = (await o.get("/api/categories")).json?.categories || [];
const dresses = cats.find((c) => c.slug === "women-dresses");
check("website categories exist (Women's Dresses …)", !!dresses && cats.some((c) => c.slug === "men-suits"), cats.map((c) => c.slug).join(","));
const img = await upload(PNG, "image/png", "hero.png");
check("photo upload works", img.status === 200 && /^\/api\/photos\//.test(img.json?.url || ""), JSON.stringify(img));
r = await o.put("/api/site/content", {
  content: {
    ...content,
    ticker: ["QA-TICKER Winter coat sale"],
    heroPhotos: [img.json.url, "javascript:alert(1)"],
    events: [{ date: "2099-05-01", title: "QA Spring Fashion Show", time: "6 pm", location: "7214 Harford Road" }, { date: "2001-01-01", title: "QA Old Event", time: "", location: "" }],
    consignTake: ["QA designer handbags"],
    aboutPhotoFlip: true,
  },
});
check("saves", r.status === 200, short(r));
check("unsafe photo links are dropped", r.json?.content?.heroPhotos?.length === 1 && r.json.content.heroPhotos[0] === img.json.url, JSON.stringify(r.json?.content?.heroPhotos));
r = await anon().get("/");
check("the banner message is live on the home page", /QA-TICKER Winter coat sale/.test(r.text));
check("the uploaded hero photo is used", r.text.includes(img.json.url));
r = await anon().get("/events");
check("upcoming events show; past events don't", /QA Spring Fashion Show/.test(r.text) && !/QA Old Event/.test(r.text));
r = await anon().get("/consign");
check("consign lists come from the manager", /QA designer handbags/.test(r.text));

section("Sponsorship, testimonials & stylists");
r = await o.get("/api/site/content");
const googleOn = !!r.json?.googleConfigured;
r = await o.put("/api/site/content", {
  content: {
    ...r.json.content,
    sponsors: [
      { name: "QA Harford Bakery", kind: "Sponsor", logo: img.json.url, description: "Sweet treats at every Sip & Shop.", url: "https://example.com/bakery" },
      { name: "QA Radio", kind: "Media", logo: "", description: "", url: "javascript:alert(1)" },
    ],
    socialPosts: [
      { url: "https://www.instagram.com/p/QA123/", caption: "QA-IG-CAPTION" },
      { url: "https://www.tiktok.com/@kys/video/7300000000000000001", caption: "" },
      { url: "https://evil.example.com/p/1", caption: "QA-BAD-POST" },
    ],
    stylists: [{ name: "QA Simone", title: "Senior Stylist", photo: img.json.url, bio: "QA-STYLIST-BIO Twenty years dressing Baltimore.", specialties: "Workwear", instagram: "" }],
    testimonials: [{ name: "QA Tanya", text: "QA-TESTIMONIAL Found my interview suit here!", rating: 5, date: "2026-11-02", source: "Email" }],
  },
});
check("sponsors, posts, stylists and testimonials save", r.status === 200 && r.json.content.sponsors.length === 2 && r.json.content.stylists.length === 1, short(r));
check("only Facebook/Instagram/TikTok post links are kept", r.json.content.socialPosts.length === 2 && !JSON.stringify(r.json.content).includes("QA-BAD-POST"));
check("unsafe sponsor links are dropped", r.json.content.sponsors[1].url === "");
r = await anon().get("/sponsorship");
check("Sponsorship page shows sponsors by type", r.status === 200 && r.text.includes("QA Harford Bakery") && r.text.includes("In the media") && r.text.includes("QA Radio"), short(r));
check("…and the social posts as embeds", r.text.includes("instagram-media") && r.text.includes("tiktok-embed") && r.text.includes("QA-IG-CAPTION"));
r = await anon().get("/testimonials");
check("Testimonials page shows the Yelp rating with a Read on Yelp link", /Yelp/.test(r.text) && r.text.includes("Read on Yelp") && r.text.includes("yelp.com/biz/"));
check("Testimonials page shows staff-added testimonials", r.status === 200 && r.text.includes("QA-TESTIMONIAL"), short(r));
if (googleOn) {
  check("…and live Google reviews", r.text.includes("QA-GOOGLE-REVIEW") && r.text.includes("Gina G."));
  check("…with the live rating and count", /4\.9<\/strong> · 131 reviews/.test(txt(r)));
} else {
  console.log("  (skipped live Google checks — start the app with GOOGLE_PLACES_API_KEY=qa GOOGLE_PLACES_BASE=http://127.0.0.1:3099)");
}
r = await anon().get("/services?service=styling&stylist=QA%20Simone");
check("Services page introduces the stylists", r.text.includes("Meet our stylists") && r.text.includes("QA Simone"));
r = await anon().get("/");
check("the menu has Sponsorship and Testimonials", r.text.includes('href="/sponsorship"') && r.text.includes('href="/testimonials"'));

section("Uploads");
const pdf = await upload(Buffer.from("%PDF-1.4\n%QA\n"), "application/pdf", "agreement.pdf", "pdf");
check("a PDF uploads as an agreement", pdf.status === 200 && /\.pdf$/.test(pdf.json?.url || ""), JSON.stringify(pdf));
const badPdf = await upload(Buffer.from("%PDF-1.4\n"), "application/pdf", "x.pdf");
check("a PDF is refused where a photo is expected", badPdf.status === 400);
const vid = await upload(Buffer.alloc(4096, 1), "video/mp4", "clip.mp4", "video");
check("a video uploads", vid.status === 200 && /\.mp4$/.test(vid.json?.url || ""), JSON.stringify(vid));
const range = await fetch(BASE + vid.json.url, { headers: { range: "bytes=0-99" } });
check("videos stream in parts (iPhone playback)", range.status === 206 && range.headers.get("content-range") === "bytes 0-99/4096" && (await range.arrayBuffer()).byteLength === 100);

section("Shop & item pages");
r = await o.post("/api/items", { title: "QA Silk Wrap Dress", brand: "Diane von Furstenberg", size: "M", price: 110, retailPrice: 498, categoryId: dresses?.id, consignorId: cid, type: "CONSIGNED", listedOnline: true, description: "QA silk jersey wrap dress." });
const dress = r.json?.item || r.json;
check("an item with a retail price is created", r.status === 201 && dress?.retailPrice === 498, short(r));
r = await o.post("/api/items", { title: "QA Hidden Item", price: 20, consignorId: cid, type: "CONSIGNED" });
const hidden = r.json?.item || r.json;
r = await anon().get("/shop?cat=women-dresses");
check("the dress shows in Women's Dresses", r.text.includes("QA Silk Wrap Dress") && /78% off retail/.test(txt(r)), short(r));
check("with the crossed-out retail and our price", r.text.includes("$498.00") && r.text.includes("$110.00"));
r = await anon().get("/shop?dept=men");
check("…but not under Men", !r.text.includes("QA Silk Wrap Dress"));
r = await anon().get("/shop?q=wrap%20dress");
check("search finds it", r.text.includes("QA Silk Wrap Dress"));
r = await anon().get("/shop?sort=savings");
check("biggest-savings sort works", r.status === 200 && r.text.includes("QA Silk Wrap Dress"));
r = await anon().get(`/item/${dress.id}`);
check("the item page shows price, savings and the hold form", r.status === 200 && /You save 78%/.test(txt(r)) && /Request a hold/.test(txt(r)) && /45-day layaway/.test(r.text), short(r));
r = await anon().get(`/item/${hidden.id}`);
check("items not listed online aren't viewable", r.status === 404, short(r));
r = await o.patch(`/api/items/${dress.id}`, { retailPrice: "" });
r = await anon().get(`/item/${dress.id}`);
check("clearing the retail price removes the savings", !/You save/.test(txt(r)));
await o.patch(`/api/items/${dress.id}`, { retailPrice: 498 });

section("Add to website (auto-sorted sections)");
r = await o.post("/api/items", { title: "Black Satin Peak Lapel Tuxedo Jacket", brand: "Pal Zileri", size: "42R", price: 95, consignorId: cid, type: "CONSIGNED", photoUrls: [img.json.url] });
const tux = r.json?.item || r.json;
r = await o.post("/api/items", { title: "14K Gold Hoop Earrings", price: 60, consignorId: cid, type: "CONSIGNED" });
const hoops = r.json?.item || r.json;
r = await o.post("/api/site/categorize", { ids: [tux.id, hoops.id, dress.id] });
const sug = r.json?.suggestions || {};
const slugOf = (id) => cats.find((c) => c.id === sug[id]?.categoryId)?.slug;
check("suggests Men's Suits for the tuxedo jacket", r.status === 200 && slugOf(tux.id) === "men-suits", JSON.stringify(sug[tux.id]));
check("suggests Women's Fine Jewelry for gold earrings", slugOf(hoops.id) === "women-fine-jewelry", JSON.stringify(sug[hoops.id]));
check("keeps a section that's already set", sug[dress.id]?.source === "current" && slugOf(dress.id) === "women-dresses", JSON.stringify(sug[dress.id]));
const otherStoreCat = "not-a-real-category-id";
r = await o.post("/api/items/bulk", { action: "addToWebsite", ids: [tux.id, hoops.id], value: [{ id: tux.id, categoryId: sug[tux.id].categoryId }, { id: hoops.id, categoryId: otherStoreCat }] });
check("puts items on the website in their section (unknown sections skipped)", r.status === 200 && r.json?.affected === 1, short(r));
r = await anon().get("/shop?cat=men-suits");
check("the tuxedo jacket now shows under Men's Suits", r.text.includes("Black Satin Peak Lapel Tuxedo Jacket"));
r = await o.post("/api/items/bulk", { action: "unlistOnline", ids: [tux.id] });
r = await anon().get("/shop?cat=men-suits");
check("taking it off the website removes it", !r.text.includes("Black Satin Peak Lapel Tuxedo Jacket"));
r = await anon().post("/api/site/categorize", { ids: [tux.id] });
check("sorting needs a staff login", [401, 307].includes(r.status), short(r));

section("Email sign-up");
r = await anon().post("/api/site/subscribe", { email: "not-an-email" });
check("rejects a bad email", r.status === 400, short(r));
r = await anon().post("/api/site/subscribe", { email: "QA.Fan@Example.com", firstName: "Qa", lastName: "Fan", textOptIn: true });
check("needs a phone number", r.status === 400, short(r));
r = await anon().post("/api/site/subscribe", { email: "QA.Fan@Example.com", phone: "443-555-0100", textOptIn: true });
check("needs a name", r.status === 400 && /name/i.test(r.json?.error || ""), short(r));
r = await anon().post("/api/site/subscribe", { email: "QA.Fan@Example.com", firstName: "Qa", lastName: "Fan", textOptIn: true, phone: "443-555-0100" });
check("signs up", r.status === 200 && r.json?.ok, short(r));
r = await anon().post("/api/site/subscribe", { email: "qa.fan@example.com", firstName: "Qa", lastName: "Fan", phone: "443-555-0100" });
check("signing up twice is fine", r.status === 200);
r = await anon().post("/api/site/subscribe", { email: "bot@example.com", firstName: "B", lastName: "Ot", phone: "443-555-0101", website: "http://spam" });
const custs = (await o.get("/api/customers?search=example.com")).json;
const list = custs?.customers || custs || [];
check("one customer per email, tagged", list.filter((c) => (c.email || "").toLowerCase() === "qa.fan@example.com").length === 1, JSON.stringify(list).slice(0, 200));
check("bots filling the hidden field are ignored", !list.some((c) => c.email === "bot@example.com"));
r = await o.get("/api/site/content");
check("the manager counts sign-ups", r.json?.counts?.subscribers >= 1, JSON.stringify(r.json?.counts));

section("Booking & hold requests");
r = await anon().post("/api/site/request", { kind: "SERVICE", service: "Personal shopping & styling", stylist: "QA Simone", firstName: "Sty", email: "sty@example.com" });
check("a styling booking can name a stylist", r.status === 201, short(r));

const today = new Date().toISOString().slice(0, 10);
r = await anon().post("/api/site/request", { kind: "SERVICE", service: "Personal shopping & styling", firstName: "Ana" });
check("needs an email or phone", r.status === 400, short(r));
r = await anon().post("/api/site/request", { kind: "SERVICE", service: "Personal shopping & styling", firstName: "Ana", email: "ana@example.com", date: "2001-01-01" });
check("refuses a past day", r.status === 400, short(r));
r = await anon().post("/api/site/request", { kind: "SERVICE", service: "Personal shopping & styling", firstName: "Ana", lastName: "Q", email: "ana@example.com", phone: "4435550101", date: "2099-06-01", time: "2:00 pm", notifyEmail: true, notifyText: true, note: "Interview outfit" });
check("a booking request is accepted", r.status === 201 && r.json?.ok, short(r));
r = await anon().post("/api/site/request", { kind: "HOLD", itemId: dress.id, firstName: "Bea", email: "bea@example.com" });
check("a hold request for an online item is accepted", r.status === 201, short(r));
r = await anon().post("/api/site/request", { kind: "HOLD", itemId: hidden.id, firstName: "Bea", email: "bea@example.com" });
check("holds only for items on the website", r.status === 404, short(r));
r = await o.get("/api/site/requests?status=NEW");
const reqs = r.json?.requests || [];
const booking = reqs.find((x) => x.firstName === "Ana");
check("the stylist is saved on the request", reqs.some((x) => x.firstName === "Sty" && x.stylist === "QA Simone"), JSON.stringify(reqs.find((x) => x.firstName === "Sty")));
check("staff see both requests", !!booking && reqs.some((x) => x.kind === "HOLD" && x.itemTitle?.includes("QA Silk Wrap Dress")), JSON.stringify(reqs).slice(0, 200));
check("the booking keeps day, time and contact choices", booking?.time === "2:00 pm" && booking?.notifyText === true && booking?.date?.startsWith("2099-06-01"));
r = await o.get("/api/email-log");
const logs = (r.json?.logs || r.json || []).filter?.((l) => l.type === "WEBSITE") || [];
check("store alert and customer confirmation emails were sent", logs.some((l) => l.to === "ana@example.com" && l.status === "SENT") && logs.length >= 3, JSON.stringify(logs).slice(0, 300));
r = await o.patch(`/api/site/requests/${booking.id}`, { status: "DONE" });
r = await o.get("/api/site/requests?status=NEW");
check("marking handled moves it out of the new list", !(r.json?.requests || []).some((x) => x.id === booking.id));
await o.patch(`/api/items/${dress.id}`, { status: "SOLD" });
r = await anon().post("/api/site/request", { kind: "HOLD", itemId: dress.id, firstName: "Cy", email: "cy@example.com" });
check("a sold item can't be held", r.status === 409, short(r));
r = await anon().get(`/item/${dress.id}`);
check("a sold item's page says it found a new home", /found a new home/.test(r.text) && !/Request a hold/.test(r.text));
r = await anon().get("/shop?cat=women-dresses");
check("…and it leaves the shop", !r.text.includes("QA Silk Wrap Dress"));

section("Gallery");
r = await o.post("/api/site/gallery", { title: "QA no media", mediaUrl: "" });
check("needs a photo or video", r.status === 400, short(r));
r = await o.post("/api/site/gallery", { title: "QA Fashion Show", description: "Runway night", mediaUrl: img.json.url, eventDate: "2026-11-01" });
const post = r.json?.post;
check("adds a photo", r.status === 201 && post?.status === "PUBLISHED", short(r));
r = await o.post("/api/site/gallery", { title: "QA Runway Clip", mediaUrl: vid.json.url, mediaType: "VIDEO" });
check("adds a video", r.status === 201, short(r));
r = await anon().get("/gallery");
check("the gallery page shows them", r.text.includes("QA Fashion Show") && r.text.includes("Runway night") && r.text.includes("<video"));
await o.patch(`/api/site/gallery/${post.id}`, { status: "HIDDEN" });
r = await anon().get("/gallery");
check("hidden posts leave the website", !r.text.includes("QA Fashion Show"));
r = await o.del(`/api/site/gallery/${post.id}`);
check("posts can be deleted", r.status === 200);

section("Spam protection");
let limited = false;
for (let i = 0; i < 12 && !limited; i++) {
  r = await anon().post("/api/site/request", { kind: "SERVICE", service: "Vending opportunities", firstName: "Bot", email: "bot@example.com" });
  limited = r.status === 429;
}
check("too many requests from one place are turned away", limited);
summary();
googleMock.close();
