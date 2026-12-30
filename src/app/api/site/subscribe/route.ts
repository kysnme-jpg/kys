import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import { getSiteStore } from "@/lib/site";
import { WEBSITE_SUBSCRIBER_TAG } from "@/lib/site-content";
import { toE164 } from "@/lib/sms";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { setUnsubscribed } from "@/lib/unsubscribe";

export const runtime = "nodejs";

const TEXT_TAG = "Website texts";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200),
  // Name, email and phone are all required (so staff know who signed up).
  firstName: z.string({ error: "Enter your first name" }).trim().min(1, "Enter your first name").max(60),
  lastName: z.string({ error: "Enter your last name" }).trim().min(1, "Enter your last name").max(60),
  phone: z.string({ error: "Enter your phone number" }).trim().min(1, "Enter your phone number").max(30),
  textOptIn: z.boolean().optional().default(false),
  website: z.string().optional().default(""), // honeypot: real visitors leave it empty
});

// POST /api/site/subscribe — public: join the email list from the website. The
// visitor becomes (or is matched to) a customer tagged "Website sign-up", so
// they're reachable from Email blast and the content feed audiences.
export async function POST(req: NextRequest) {
  if (!rateLimit(`subscribe:${clientIp(req)}`, 8, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many sign-ups from here. Please try again later." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
  const { email, firstName, lastName, phone, textOptIn, website } = parsed.data;
  if (website) return NextResponse.json({ ok: true }); // a bot filled the hidden field

  if (!toE164(phone)) return NextResponse.json({ error: "Enter a valid phone number, e.g. 443-555-0100." }, { status: 400 });

  const store = await getSiteStore();
  if (!store) return NextResponse.json({ error: "Store not configured" }, { status: 503 });

  let customer = await db.customer.findFirst({ where: { storeId: store.id, email: { equals: email, mode: "insensitive" } } });
  if (!customer) {
    customer = await db.customer.create({
      data: { storeId: store.id, firstName, lastName, email, phone, source: "Website sign-up" },
    });
  } else if (!customer.phone || !customer.firstName || !customer.lastName) {
    // Already a customer: fill in anything missing, never overwrite what staff entered.
    customer = await db.customer.update({
      where: { id: customer.id },
      data: {
        ...(!customer.phone ? { phone } : {}),
        ...(!customer.firstName ? { firstName } : {}),
        ...(!customer.lastName ? { lastName } : {}),
      },
    });
  }

  // Signing up again means they want emails again.
  await setUnsubscribed(store.id, email, false);

  const tags = [WEBSITE_SUBSCRIBER_TAG, ...(textOptIn ? [TEXT_TAG] : [])];
  for (const name of tags) {
    const tag = await db.tag.upsert({ where: { storeId_name: { storeId: store.id, name } }, update: {}, create: { storeId: store.id, name, color: "#6E2C84" } });
    await db.tagAssignment.createMany({ data: [{ tagId: tag.id, customerId: customer.id }], skipDuplicates: true });
  }

  return NextResponse.json({ ok: true });
}
