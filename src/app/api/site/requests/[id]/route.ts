import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";

// PATCH /api/site/requests/:id { status: "NEW" | "DONE" } — mark a request handled (or reopen it).
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const storeId = (session.user as any).storeId;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (body.status !== "NEW" && body.status !== "DONE") return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  const r = await db.siteRequest.updateMany({ where: { id, storeId }, data: { status: body.status } });
  if (r.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ updated: true });
}
