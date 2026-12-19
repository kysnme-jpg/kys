import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { requireInternal } from "@/lib/authz";
import { deleteConsignorSafely } from "@/lib/consignor-delete";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const storeId = (session.user as any).storeId;

  const consignor = await db.consignor.findFirst({
    where: { id, storeId },
    omit: { portalPassword: false }, // read only to report whether a login exists
    include: {
      items: {
        orderBy: { createdAt: "desc" },
        include: {
          category: { select: { name: true } },
          // Charges still to come off when it sells (for the Payout tab).
          fees: { where: { chargedAt: null }, select: { label: true, amount: true } },
        },
      },
      ledgerEntries: {
        orderBy: { createdAt: "desc" },
        take: 50,
      },
      payouts: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      emailLogs: {
        orderBy: { createdAt: "desc" },
        take: 30,
      },
    },
  });

  if (!consignor) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Never send the hash — only whether a portal login has been set up.
  const { portalPassword, ...safe } = consignor;
  return NextResponse.json({ ...safe, portalLoginSet: !!portalPassword });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const storeId = (session.user as any).storeId;
  const body = await req.json();

  const data: Record<string, any> = {};
  for (const k of ["firstName", "lastName", "email", "phone", "address", "notes", "zelleHandle", "cashAppHandle"] as const) {
    if (body[k] !== undefined) data[k] = body[k] || null;
  }
  if (body.splitPercent !== undefined) data.splitPercent = Math.max(0, Math.min(100, Number(body.splitPercent) || 0));
  if (body.portalEnabled !== undefined) data.portalEnabled = !!body.portalEnabled;
  if (body.payoutMethod !== undefined) data.payoutMethod = body.payoutMethod || null;
  if (body.unsoldPreference !== undefined) data.unsoldPreference = body.unsoldPreference || null;

  const consignor = await db.consignor.updateMany({ where: { id, storeId }, data });

  return NextResponse.json({ updated: consignor.count });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireInternal(req);
  if (!g.ok) return g.res;
  const { id } = await params;
  const r = await deleteConsignorSafely(g.actor, id);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ deleted: true });
}
