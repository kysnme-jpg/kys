import { db } from "@/lib/db";
import type { Actor } from "@/lib/authz";
import { removeEmptyConsignorThread } from "@/lib/messaging/external";

/**
 * Delete a consignor who has no real history (no items, earnings, payouts,
 * contracts or messages). Clears what's harmless first: an empty message thread
 * (opening their page creates one), their tags, and the link from emails already
 * sent (the email log keeps them). Otherwise says exactly what's in the way.
 */
export async function deleteConsignorSafely(actor: Extract<Actor, { class: "INTERNAL" }>, id: string): Promise<{ ok: true; name: string } | { ok: false; status: number; error: string }> {
  const c = await db.consignor.findFirst({
    where: { id, storeId: actor.storeId },
    select: { firstName: true, lastName: true, _count: { select: { items: true, ledgerEntries: true, payouts: true, contracts: true, messages: true } } },
  });
  if (!c) return { ok: false, status: 404, error: "Not found" };
  const name = `${c.firstName} ${c.lastName}`.trim();
  const n = c._count;
  const blockers: string[] = [
    n.items ? `${n.items} item${n.items === 1 ? "" : "s"}` : "",
    n.ledgerEntries ? `${n.ledgerEntries} earning/payment record${n.ledgerEntries === 1 ? "" : "s"}` : "",
    n.payouts ? `${n.payouts} payout${n.payouts === 1 ? "" : "s"}` : "",
    n.contracts ? `${n.contracts} contract${n.contracts === 1 ? "" : "s"}` : "",
    n.messages ? "messages" : "",
  ].filter(Boolean);
  if (!blockers.length && (await removeEmptyConsignorThread(actor, id)) === "has-messages") blockers.push("messages");
  if (blockers.length) return { ok: false, status: 409, error: `${name} can't be deleted — they have ${blockers.join(", ")}. Move or remove those first.` };

  await db.emailLog.updateMany({ where: { consignorId: id, storeId: actor.storeId }, data: { consignorId: null } });
  await db.consignor.delete({ where: { id } });
  return { ok: true, name };
}
