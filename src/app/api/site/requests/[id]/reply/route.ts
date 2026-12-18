import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireInternal } from "@/lib/authz";
import { sendSiteRequestReplyEmail } from "@/lib/email";
import { sendSms, smsConfigured, toE164 } from "@/lib/sms";

export const runtime = "nodejs";

const Body = z.object({
  message: z.string().trim().min(1, "Write a reply first.").max(5000),
  email: z.boolean().default(true),
  text: z.boolean().default(false),
  markHandled: z.boolean().default(true),
});

// POST /api/site/requests/:id/reply — answer a website request by email and/or
// text from Website → Requests. The reply is saved with the request.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireInternal(req);
  if (!g.ok) return g.res;
  const { id } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid reply" }, { status: 400 });
  const { message, markHandled } = parsed.data;

  const r = await db.siteRequest.findFirst({ where: { id, storeId: g.actor.storeId } });
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const byEmail = parsed.data.email && !!r.email;
  const phone = toE164(r.phone);
  const byText = parsed.data.text && !!phone;
  if (!byEmail && !byText) return NextResponse.json({ error: r.email || r.phone ? "Choose email or text." : "This request has no email or phone to reply to." }, { status: 400 });
  if (byText && !smsConfigured() && process.env.EMAIL_DRY_RUN !== "1") return NextResponse.json({ error: "Text messages aren't set up yet — send by email instead." }, { status: 400 });

  const store = await db.store.findUnique({ where: { id: g.actor.storeId }, select: { name: true, email: true, phone: true, address: true } });
  const storeName = store?.name || "Our store";
  const name = `${r.firstName} ${r.lastName}`.trim();

  let emailOk: boolean | null = null, textOk: boolean | null = null;
  const errors: string[] = [];
  if (byEmail) {
    const res = await sendSiteRequestReplyEmail(r.email!, {
      storeName, kind: r.kind === "HOLD" ? "HOLD" : "SERVICE", service: r.service, stylist: r.stylist, itemTitle: r.itemTitle,
      when: [r.date ? r.date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }) : null, r.time].filter(Boolean).join(" at ") || null,
      name, email: r.email, phone: r.phone, note: r.note, contactBy: [r.notifyEmail && "email", r.notifyText && "text"].filter(Boolean).join(" & ") || "email",
      message, replyTo: store?.email || null, storePhone: store?.phone, storeAddress: store?.address,
    });
    emailOk = res.ok;
    if (!res.ok) errors.push(`Email: ${res.error || "didn't send"}`);
  }
  if (byText) {
    const res = await sendSms(phone, `${storeName}: ${message}${store?.phone ? ` — ${store.phone}` : ""}`);
    textOk = res.ok;
    if (!res.ok) errors.push(`Text: ${res.error || "didn't send"}`);
  }
  const anyOk = !!emailOk || !!textOk;
  const reply = await db.siteRequestReply.create({
    data: { requestId: r.id, body: message, byEmail, byText, emailOk, textOk, error: errors.join(" · ") || null, sentBy: g.actor.displayName || "" },
  });
  if (anyOk && markHandled) await db.siteRequest.update({ where: { id: r.id }, data: { status: "DONE" } });

  if (!anyOk) return NextResponse.json({ error: errors.join(" · ") || "Couldn't send the reply.", reply }, { status: 502 });
  return NextResponse.json({ sent: true, reply, warning: errors.join(" · ") || undefined });
}
