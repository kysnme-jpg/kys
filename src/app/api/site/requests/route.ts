import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { smsConfigured } from "@/lib/sms";
import { db } from "@/lib/db";

export const runtime = "nodejs";

// GET /api/site/requests?status=NEW|DONE — website booking and hold requests (staff).
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const storeId = (session.user as any).storeId;
  const status = new URL(req.url).searchParams.get("status");
  const requests = await db.siteRequest.findMany({
    where: { storeId, ...(status === "NEW" || status === "DONE" ? { status } : {}) },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { replies: { orderBy: { createdAt: "asc" } } },
  });
  return NextResponse.json({ requests, smsReady: smsConfigured() });
}
