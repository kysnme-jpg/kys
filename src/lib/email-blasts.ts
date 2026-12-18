import { db } from "@/lib/db";

// Helpers for Email blast records: who already got a blast (so a re-send skips
// them) and why people didn't.

/** Every address that received this blast or any re-send of it. */
export async function familySentEmails(storeId: string, blastId: string): Promise<Set<string> | null> {
  const root = await db.emailBlast.findFirst({ where: { id: blastId, storeId }, select: { id: true, parentId: true } });
  if (!root) return null;
  const rootId = root.parentId || root.id;
  const family = await db.emailBlast.findMany({ where: { storeId, OR: [{ id: rootId }, { parentId: rootId }] }, select: { id: true } });
  const got = await db.emailBlastRecipient.findMany({ where: { blastId: { in: family.map((f) => f.id) }, status: "SENT" }, select: { email: true } });
  return new Set(got.map((g) => g.email.trim().toLowerCase()));
}

/** Addresses to leave out: those an earlier blast reached, plus any listed by the caller. */
export async function excludedEmails(storeId: string, blastId: unknown, emails: unknown): Promise<Set<string> | "bad-blast"> {
  const out = new Set<string>();
  if (Array.isArray(emails)) for (const e of emails.slice(0, 20000)) if (typeof e === "string") out.add(e.trim().toLowerCase());
  if (typeof blastId === "string" && blastId) {
    const got = await familySentEmails(storeId, blastId);
    if (!got) return "bad-blast";
    for (const g of got) out.add(g);
  }
  return out;
}

/** The most common reasons people didn't get it. */
export function topReasons(outcomes: { status: string; reason?: string | null }[]): { reason: string; count: number }[] {
  const m = new Map<string, number>();
  for (const o of outcomes) if (o.status !== "SENT") { const k = (o.reason || "Not sent").replace(/ \(did you mean .*\)$/, ""); m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count).slice(0, 4);
}
