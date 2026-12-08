import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { visitStats } from "@/lib/site-visits";

export const runtime = "nodejs";

// GET /api/site/visits?days=30 — Website → Visitors (owners and managers).
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = session.user as { storeId?: string; role?: string };
  if (!["OWNER", "MANAGER"].includes(String(u.role || ""))) return NextResponse.json({ error: "Owners and managers only" }, { status: 403 });
  const days = [7, 30, 90, 365].includes(Number(req.nextUrl.searchParams.get("days"))) ? Number(req.nextUrl.searchParams.get("days")) : 30;
  const store = await db.store.findUnique({ where: { id: u.storeId! }, select: { timezone: true } });
  return NextResponse.json(await visitStats(u.storeId!, store?.timezone || "America/New_York", days));
}
