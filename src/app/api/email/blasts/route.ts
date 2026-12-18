import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requirePermission, PERMISSIONS } from "@/lib/authz";

export const runtime = "nodejs";

// GET /api/email/blasts — recent blasts with their true numbers, plus older
// blasts (sent before per-person records) from the email log.
export async function GET(req: NextRequest) {
  const g = await requirePermission(req, PERMISSIONS.CONTENT_ADMIN);
  if (!g.ok) return g.res;
  const storeId = g.actor.storeId;
  const [blasts, legacy] = await Promise.all([
    db.emailBlast.findMany({ where: { storeId }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, subject: true, audience: true, sent: true, failed: true, invalid: true, flyerUrl: true, parentId: true, createdAt: true } }),
    db.emailLog.findMany({ where: { storeId, type: "BROADCAST" }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, subject: true, to: true, status: true, createdAt: true } }),
  ]);
  return NextResponse.json({ blasts, legacy });
}
