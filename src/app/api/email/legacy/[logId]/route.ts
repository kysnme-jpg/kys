import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requirePermission, PERMISSIONS } from "@/lib/authz";
import { recipientsFromEmailService } from "@/lib/email";

export const runtime = "nodejs";
export const maxDuration = 120;

// GET /api/email/legacy/:logId — for a blast sent before per-person records were
// kept: ask the email service which addresses actually received it, so it can be
// sent again to just the people who missed it.
export async function GET(req: NextRequest, { params }: { params: Promise<{ logId: string }> }) {
  const g = await requirePermission(req, PERMISSIONS.CONTENT_ADMIN);
  if (!g.ok) return g.res;
  const { logId } = await params;
  const log = await db.emailLog.findFirst({ where: { id: logId, storeId: g.actor.storeId, type: "BROADCAST" } });
  if (!log) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const subject = (log.subject || "").replace(/ \(with flyer\)$/, "");
  // The send started a little before the log row was written.
  const from = new Date(log.createdAt.getTime() - 30 * 60 * 1000);
  const to = new Date(log.createdAt.getTime() + 5 * 60 * 1000);
  const found = process.env.EMAIL_DRY_RUN === "1" && process.env.QA_LEGACY_RECEIVED
    ? { emails: process.env.QA_LEGACY_RECEIVED.split(",").map((e) => e.trim().toLowerCase()), scanned: 0 }
    : await recipientsFromEmailService(subject, from, to);
  if (!found) return NextResponse.json({ error: "Couldn't ask the email service (check RESEND_API_KEY)." }, { status: 502 });
  return NextResponse.json({ subject, sentAt: log.createdAt, received: found.emails, receivedCount: found.emails.length });
}
