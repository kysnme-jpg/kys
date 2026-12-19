import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requirePermission, PERMISSIONS } from "@/lib/authz";
import { resolveAudienceRecipients } from "@/lib/audience-recipients";
import { familySentEmails, topReasons } from "@/lib/email-blasts";
import { sendBroadcast } from "@/lib/email";
import { getBaseUrl } from "@/lib/base-url";
import { unsubscribeUrl } from "@/lib/unsubscribe";
import type { AudienceTarget } from "@/lib/posts";

export const runtime = "nodejs";
export const maxDuration = 300;

// POST /api/email/blasts/:id/resend — send the same email (subject, message,
// flyer) to everyone in its audience who hasn't received it yet: people it failed
// for, people whose address was fixed since, and people added since.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requirePermission(req, PERMISSIONS.CONTENT_ADMIN);
  if (!g.ok) return g.res;
  if (g.actor.class !== "INTERNAL") return NextResponse.json({ error: "Staff only." }, { status: 403 });
  const { id } = await params;
  const blast = await db.emailBlast.findFirst({ where: { id, storeId: g.actor.storeId } });
  if (!blast) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const rootId = blast.parentId || blast.id;
  const got = (await familySentEmails(g.actor.storeId, rootId)) ?? new Set<string>();
  const target = JSON.parse(blast.audienceJson) as AudienceTarget;
  const recipients = (await resolveAudienceRecipients(g.actor.storeId, target)).filter((r) => !got.has(r.email.trim().toLowerCase()));
  if (!recipients.length) return NextResponse.json({ error: "Everyone in that audience already got it." }, { status: 400 });

  const store = await db.store.findUnique({ where: { id: g.actor.storeId }, select: { name: true, address: true } });
  const base = getBaseUrl(req);
  const flyer = blast.flyerUrl ? { url: getBaseUrl(req) + blast.flyerUrl, kind: /\.pdf$/i.test(blast.flyerUrl) ? ("pdf" as const) : ("image" as const) } : null;
  const result = await sendBroadcast({ recipients, subject: blast.subject, message: blast.message, storeName: store?.name || "Our Store", flyer,
    unsubscribe: { urlFor: (email: string) => unsubscribeUrl(base, g.actor.storeId, email), storeAddress: store?.address } });
  if (result.skipped) return NextResponse.json({ error: "Email isn't configured on the server (RESEND_API_KEY missing)." }, { status: 502 });

  const again = await db.emailBlast.create({
    data: {
      storeId: g.actor.storeId, subject: blast.subject, message: blast.message, flyerUrl: blast.flyerUrl,
      audience: `${blast.audience.replace(/ \(.*\)$/, "")} (re-send to those who missed it)`, audienceJson: blast.audienceJson,
      sent: result.sent, failed: result.failed, invalid: result.invalid, parentId: rootId,
      recipients: { createMany: { data: result.outcomes.map((o) => ({ email: o.email, name: o.name, status: o.status, reason: o.reason ?? null })) } },
    },
    select: { id: true },
  });
  return NextResponse.json({ id: again.id, sent: result.sent, failed: result.failed, invalid: result.invalid, total: recipients.length, reasons: topReasons(result.outcomes) });
}
