import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requirePermission, PERMISSIONS } from "@/lib/authz";
import { resolveAudienceRecipients } from "@/lib/audience-recipients";
import { validateAudience, describeAudience, type AudienceScope } from "@/lib/posts";
import { sendBroadcast, sendBroadcastTest, type BroadcastFlyer } from "@/lib/email";
import { getBaseUrl } from "@/lib/base-url";
import { excludedEmails, topReasons } from "@/lib/email-blasts";
import { unsubscribeUrl } from "@/lib/unsubscribe";

export const runtime = "nodejs";

/**
 * Send an audience email (§5). CONTENT_ADMIN only. Reuses the same audience
 * model as the content feed, so targeting is identical across both.
 */
export async function POST(req: NextRequest) {
  const g = await requirePermission(req, PERMISSIONS.CONTENT_ADMIN);
  if (!g.ok) return g.res;
  if (g.actor.class !== "INTERNAL") return NextResponse.json({ error: "Staff only." }, { status: 403 });
  const actor = g.actor;

  const body = await req.json().catch(() => ({}));
  const subject = String(body.subject || "").trim();
  const message = String(body.message || "").trim();
  const isTest = !!body.test;

  if (!subject) return NextResponse.json({ error: "A subject is required." }, { status: 400 });
  if (!message) return NextResponse.json({ error: "Write a message first." }, { status: 400 });

  // Optional flyer: must be one of this store's own uploads (picture or PDF).
  let flyer: BroadcastFlyer | null = null;
  if (body.flyerUrl) {
    const path = String(body.flyerUrl);
    const ok = path.startsWith(`/api/photos/${actor.storeId}/`) && /^\/api\/photos\/[A-Za-z0-9_\-./]+\.(jpg|jpeg|png|webp|gif|pdf)$/i.test(path) && !path.includes("..");
    if (!ok) return NextResponse.json({ error: "That flyer couldn't be used — please upload it again." }, { status: 400 });
    flyer = { url: getBaseUrl(req) + path, kind: /\.pdf$/i.test(path) ? "pdf" : "image" };
  }

  const target = { scope: body.audienceScope as AudienceScope, role: body.audienceRole, tag: body.audienceTag };
  const audErr = validateAudience(target);
  if (audErr) return NextResponse.json({ error: audErr }, { status: 400 });

  const store = await db.store.findUnique({ where: { id: actor.storeId }, select: { name: true, address: true } });
  const storeName = store?.name || "Our Store";
  const base = getBaseUrl(req);
  const unsubscribe = { urlFor: (email: string) => unsubscribeUrl(base, actor.storeId, email), storeAddress: store?.address };

  // Test send → only to the logged-in staffer's own email.
  if (isTest) {
    const me = await db.user.findUnique({ where: { id: actor.userId }, select: { email: true } });
    if (!me?.email) return NextResponse.json({ error: "Your account has no email address to send a test to." }, { status: 400 });
    const res = await sendBroadcastTest({ to: me.email, subject, message, storeName, flyer, unsubscribe });
    if (!res.ok) return NextResponse.json({ error: res.error || "Test send failed." }, { status: 502 });
    return NextResponse.json({ test: true, to: me.email });
  }

  // Real send — optionally leaving out people who already got an earlier blast.
  const exclude = await excludedEmails(actor.storeId, body.excludeBlastId, body.excludeEmails);
  if (exclude === "bad-blast") return NextResponse.json({ error: "That earlier blast wasn't found." }, { status: 400 });
  const recipients = (await resolveAudienceRecipients(actor.storeId, target)).filter((r) => !exclude.has(r.email.trim().toLowerCase()));
  if (recipients.length === 0) {
    return NextResponse.json({ error: exclude.size ? "Everyone in that audience already got it." : "That audience has no one with an email address." }, { status: 400 });
  }

  const result = await sendBroadcast({ recipients, subject, message, storeName, flyer, unsubscribe });
  if (result.skipped) {
    return NextResponse.json({ error: "Email isn't configured on the server (RESEND_API_KEY missing)." }, { status: 502 });
  }

  // Keep a record of the blast and what happened to each person.
  const blast = await db.emailBlast.create({
    data: {
      storeId: actor.storeId, subject, message, flyerUrl: body.flyerUrl ? String(body.flyerUrl) : null,
      audience: describeAudience(target) + (exclude.size ? ` (leaving out ${exclude.size} who already got it)` : ""),
      audienceJson: JSON.stringify(target), sent: result.sent, failed: result.failed, invalid: result.invalid,
      parentId: typeof body.excludeBlastId === "string" && body.excludeBlastId ? body.excludeBlastId : null,
      recipients: { createMany: { data: result.outcomes.map((o) => ({ email: o.email, name: o.name, status: o.status, reason: o.reason ?? null })) } },
    },
    select: { id: true },
  });

  return NextResponse.json({ id: blast.id, sent: result.sent, failed: result.failed, invalid: result.invalid, total: recipients.length, reasons: topReasons(result.outcomes) });
}
