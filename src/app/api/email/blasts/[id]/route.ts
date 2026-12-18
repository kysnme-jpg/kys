import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requirePermission, PERMISSIONS } from "@/lib/authz";
import { resolveAudienceRecipients } from "@/lib/audience-recipients";
import { familySentEmails, topReasons } from "@/lib/email-blasts";
import type { AudienceTarget } from "@/lib/posts";

export const runtime = "nodejs";

// GET /api/email/blasts/:id — who didn't get this blast and why, and how many
// people in the audience (as it is now) still haven't got it.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requirePermission(req, PERMISSIONS.CONTENT_ADMIN);
  if (!g.ok) return g.res;
  const { id } = await params;
  const blast = await db.emailBlast.findFirst({ where: { id, storeId: g.actor.storeId } });
  if (!blast) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const notSent = await db.emailBlastRecipient.findMany({ where: { blastId: id, status: { not: "SENT" } }, orderBy: [{ status: "asc" }, { email: "asc" }], take: 2000, select: { email: true, name: true, status: true, reason: true } });
  const got = (await familySentEmails(g.actor.storeId, blast.parentId || id)) ?? new Set<string>();
  const target = JSON.parse(blast.audienceJson) as AudienceTarget;
  const stillMissing = (await resolveAudienceRecipients(g.actor.storeId, target)).filter((r) => !got.has(r.email.trim().toLowerCase())).length;
  return NextResponse.json({ id, subject: blast.subject, sent: blast.sent, failed: blast.failed, invalid: blast.invalid, gotItSoFar: got.size, stillMissing, reasons: topReasons(notSent), notSent });
}
