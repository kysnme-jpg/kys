import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { calcConsignorCredit } from "@/lib/utils";
import { chargeItemFees } from "@/lib/item-fees";

// Bulk actions on items: setStatus, listOnline, unlistOnline, delete, markdownPercent.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const storeId = (session.user as any).storeId;

  const { action, ids, value } = await req.json();
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "No items selected" }, { status: 400 });
  }
  const where = { id: { in: ids as string[] }, storeId };

  try {
    if (action === "setStatus") {
      // A bulk return logs a ledger note per consigned item, so it matches a
      // single return (pencil → Status → Returned). Other statuses are a plain update.
      if (value === "RETURNED") {
        const items = await db.item.findMany({ where, include: { consignor: true } });
        let affected = 0;
        for (const it of items) {
          await db.$transaction(async (tx: any) => {
            await tx.item.update({ where: { id: it.id }, data: { status: "RETURNED" } });
            if (it.status !== "RETURNED" && it.type === "CONSIGNED" && it.consignorId) {
              await tx.ledgerEntry.create({
                data: { consignorId: it.consignorId, itemId: it.id, type: "ADJUSTMENT", amount: 0, note: `Returned: "${it.title}" to consignor` },
              });
            }
          });
          affected++;
        }
        return NextResponse.json({ affected });
      }
      const r = await db.item.updateMany({ where, data: { status: value } });
      return NextResponse.json({ affected: r.count });
    }
    if (action === "markSold") {
      // Mark each item sold AND credit its consignor (same rules as a single
      // sale: skip POS-sold or already-credited items to avoid double-counting).
      const items = await db.item.findMany({ where, include: { consignor: true } });
      let affected = 0;
      for (const it of items) {
        await db.$transaction(async (tx: any) => {
          await tx.item.update({ where: { id: it.id }, data: { status: "SOLD", soldAt: it.soldAt ?? new Date() } });
          if (it.type === "CONSIGNED" && it.consignorId) {
            const hasPos = await tx.saleItem.findFirst({ where: { itemId: it.id } });
            const manual = await tx.ledgerEntry.findFirst({ where: { itemId: it.id, type: "SALE_CREDIT" } });
            if (!hasPos && !manual) {
              const split = (it.splitPercent ?? it.consignor?.splitPercent ?? 50) as number;
              const credit = calcConsignorCredit(it.price, split);
              if (credit > 0) {
                await tx.ledgerEntry.create({ data: { consignorId: it.consignorId, itemId: it.id, type: "SALE_CREDIT", amount: credit, note: `Sold: "${it.title}" — ${split}% split` } });
                await tx.consignor.update({ where: { id: it.consignorId }, data: { balance: { increment: credit } } });
              }
            }
            await chargeItemFees(tx, it);
          }
        });
        affected++;
      }
      return NextResponse.json({ affected });
    }
    if (action === "addToWebsite") {
      // value: [{ id, categoryId }] — put each item on the website in its
      // section (category). Only this store's items and categories are used.
      const list = Array.isArray(value) ? (value as { id?: unknown; categoryId?: unknown }[]) : [];
      const wanted = new Map<string, string>();
      for (const v of list) if (typeof v?.id === "string" && typeof v?.categoryId === "string" && (ids as string[]).includes(v.id)) wanted.set(v.id, v.categoryId);
      const okCats = new Set((await db.category.findMany({ where: { storeId, id: { in: [...new Set(wanted.values())] } }, select: { id: true } })).map((c) => c.id));
      let affected = 0;
      for (const [id, categoryId] of wanted) {
        if (!okCats.has(categoryId)) continue;
        const r = await db.item.updateMany({ where: { id, storeId }, data: { categoryId, listedOnline: true } });
        affected += r.count;
      }
      return NextResponse.json({ affected });
    }
    if (action === "listOnline" || action === "unlistOnline") {
      const r = await db.item.updateMany({ where, data: { listedOnline: action === "listOnline" } });
      return NextResponse.json({ affected: r.count });
    }
    if (action === "delete") {
      // Sold items (and anything with a sale on record) stay — they're part of the
      // sales, payout and tax history. Everything else selected is deleted.
      const r = await db.item.deleteMany({ where: { ...where, status: { not: "SOLD" }, saleItems: { none: {} } } });
      return NextResponse.json({ affected: r.count, skipped: ids.length - r.count });
    }
    if (action === "markdownPercent") {
      // Reduce price by N% for each selected item.
      const pct = Math.max(0, Math.min(100, Number(value) || 0));
      const items = await db.item.findMany({ where, select: { id: true, price: true } });
      await db.$transaction(
        items.map((it: any) =>
          db.item.update({ where: { id: it.id }, data: { price: parseFloat((it.price * (1 - pct / 100)).toFixed(2)) } })
        )
      );
      return NextResponse.json({ affected: items.length });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Some items couldn't be changed (sold items can't be deleted)" }, { status: 409 });
  }
}
