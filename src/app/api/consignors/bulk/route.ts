import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { requireInternal } from "@/lib/authz";
import { deleteConsignorSafely } from "@/lib/consignor-delete";
import { db } from "@/lib/db";

// Bulk actions on consignors: setSplit, enablePortal, disablePortal, delete.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const storeId = (session.user as any).storeId;

  const { action, ids, value } = await req.json();
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "No consignors selected" }, { status: 400 });
  }
  const where = { id: { in: ids as string[] }, storeId };

  try {
    if (action === "setSplit") {
      const n = Math.max(0, Math.min(100, Number(value) || 0));
      const r = await db.consignor.updateMany({ where, data: { splitPercent: n } });
      return NextResponse.json({ affected: r.count });
    }
    if (action === "enablePortal") {
      const r = await db.consignor.updateMany({ where, data: { portalEnabled: true } });
      return NextResponse.json({ affected: r.count });
    }
    if (action === "disablePortal") {
      const r = await db.consignor.updateMany({ where, data: { portalEnabled: false } });
      return NextResponse.json({ affected: r.count });
    }
    if (action === "delete") {
      const g = await requireInternal(req);
      if (!g.ok) return g.res;
      let affected = 0;
      const problems: string[] = [];
      for (const id of ids as string[]) {
        const r = await deleteConsignorSafely(g.actor, id);
        if (r.ok) affected++; else if (r.status !== 404) problems.push(r.error);
      }
      if (problems.length && !affected) return NextResponse.json({ error: problems.join("\n") }, { status: 409 });
      return NextResponse.json({ affected, ...(problems.length ? { warning: problems.join("\n") } : {}) });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Some consignors couldn't be changed (they may have items or payouts)" }, { status: 409 });
  }
}
