import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { sendSiteRequestConfirmationEmail, sendSiteRequestStoreEmail } from "@/lib/email";
import { logEmail } from "@/lib/email-log";
import { resolveStoreAlertEmail } from "@/lib/notifications";
import { sendSms, toE164 } from "@/lib/sms";
import { getBaseUrl } from "@/lib/base-url";
import { todayIn } from "@/lib/day-range";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const opt = (max: number) => z.string().trim().max(max).optional().default("");

const schema = z.object({
  kind: z.enum(["SERVICE", "HOLD"]),
  service: opt(80),
  stylist: opt(80),
  itemId: opt(40),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  time: opt(30),
  firstName: z.string().trim().min(1, "Enter your first name").max(60),
  lastName: opt(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200).optional().or(z.literal("")),
  phone: opt(30),
  notifyEmail: z.boolean().optional().default(true),
  notifyText: z.boolean().optional().default(false),
  note: opt(1000),
  website: z.string().optional().default(""), // honeypot
});

const prettyDay = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
};

// POST /api/site/request — public: request a service appointment, or ask the
// store to hold an item. The store is alerted by email (and text, if set up);
// the customer gets a confirmation by email and/or text, as they chose.
export async function POST(req: NextRequest) {
  if (!rateLimit(`site-request:${clientIp(req)}`, 10, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests from here. Please call us instead." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
  const r = parsed.data;
  if (r.website) return NextResponse.json({ ok: true });

  const email = r.email || "";
  const phoneE164 = toE164(r.phone);
  if (!email && !phoneE164) return NextResponse.json({ error: "Enter an email address or a mobile number so we can reach you." }, { status: 400 });
  if (r.notifyText && !phoneE164) return NextResponse.json({ error: "Enter a mobile number to get text messages." }, { status: 400 });
  const notifyEmail = r.notifyEmail && !!email;
  const notifyText = r.notifyText && !!phoneE164;

  const store = await getSiteStore();
  if (!store) return NextResponse.json({ error: "Store not configured" }, { status: 503 });

  if (r.date && r.date < todayIn(store.timezone)) return NextResponse.json({ error: "Pick a day that hasn't passed." }, { status: 400 });

  let itemTitle: string | null = null;
  let itemUrl: string | null = null;
  const base = getBaseUrl(req);
  if (r.kind === "HOLD") {
    const item = r.itemId ? await db.item.findFirst({ where: { id: r.itemId, storeId: store.id, listedOnline: true }, select: { id: true, title: true, brand: true, status: true } }) : null;
    if (!item) return NextResponse.json({ error: "That item isn't available online anymore." }, { status: 404 });
    if (item.status !== "ACTIVE") return NextResponse.json({ error: "Sorry — this item has just sold." }, { status: 409 });
    itemTitle = [item.brand, item.title].filter(Boolean).join(" — ");
    itemUrl = `${base}/item/${item.id}`;
  } else if (!r.service) {
    return NextResponse.json({ error: "Choose a service." }, { status: 400 });
  }

  const saved = await db.siteRequest.create({
    data: {
      storeId: store.id,
      kind: r.kind,
      service: r.kind === "SERVICE" ? r.service : null,
      stylist: r.kind === "SERVICE" && r.stylist ? r.stylist : null,
      itemId: r.kind === "HOLD" ? r.itemId : null,
      itemTitle,
      date: r.date ? new Date(`${r.date}T00:00:00.000Z`) : null,
      time: r.time || null,
      firstName: r.firstName,
      lastName: r.lastName,
      email: email || null,
      phone: r.phone || null,
      notifyEmail,
      notifyText,
      note: r.note || null,
    },
  });

  const name = [r.firstName, r.lastName].filter(Boolean).join(" ");
  const when = r.date ? `${prettyDay(r.date)}${r.time ? ` at ${r.time}` : ""}` : r.time || null;
  const contactBy = [notifyEmail && "email", notifyText && "text"].filter(Boolean).join(" & ") || (email ? "email" : "phone call");
  const details = { storeName: store.name, kind: r.kind, service: saved.service, stylist: saved.stylist, itemTitle, itemUrl, when, name, email: email || null, phone: r.phone || null, note: r.note || null, contactBy };

  // Alert the store (email always; text when a number is set on the Website page).
  const content = await getSiteContent(store.id);
  const alertTo = await resolveStoreAlertEmail(store.id);
  const sends: Promise<unknown>[] = [];
  if (alertTo) {
    sends.push(
      sendSiteRequestStoreEmail(alertTo, { ...details, dashboardUrl: `${base}/website?tab=requests` }).then((res) =>
        logEmail({ storeId: store.id, to: alertTo, type: "WEBSITE", subject: `New website ${r.kind === "HOLD" ? "hold" : "booking"} request`, status: res.ok ? "SENT" : "FAILED" }),
      ),
    );
  }
  if (content.alertPhone) {
    const what = r.kind === "HOLD" ? `hold: ${itemTitle}` : `booking: ${saved.service}${saved.stylist ? ` with ${saved.stylist}` : ""}`;
    sends.push(sendSms(content.alertPhone, `New website ${what} — ${name}${when ? `, ${when}` : ""}. ${email || r.phone}`));
  }
  // Confirm to the customer.
  if (notifyEmail) {
    sends.push(
      sendSiteRequestConfirmationEmail(email, { ...details, storePhone: store.phone, storeAddress: store.address }).then((res) =>
        logEmail({ storeId: store.id, to: email, type: "WEBSITE", subject: "Website request received", status: res.ok ? "SENT" : "FAILED" }),
      ),
    );
  }
  if (notifyText) {
    const what = r.kind === "HOLD" ? `your hold request for ${itemTitle}` : `your ${saved.service} request${when ? ` for ${when}` : ""}`;
    sends.push(sendSms(phoneE164, `${store.name}: we received ${what}. We'll be in touch to confirm. Reply STOP to opt out.`));
  }
  await Promise.allSettled(sends);

  return NextResponse.json({ ok: true, id: saved.id }, { status: 201 });
}
