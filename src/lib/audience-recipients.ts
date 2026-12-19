import { db } from "@/lib/db";
import { DB_ROLE_TO_INTERNAL } from "@/lib/authz.permissions";
import type { AudienceTarget } from "@/lib/posts";
import { peopleWithTag } from "@/lib/tags";
import { unsubscribedEmails } from "@/lib/unsubscribe";

/**
 * Resolve an audience (§2 targeting) to a de-duplicated list of email
 * recipients, store-scoped. Shared by the audience email composer (§5) so a
 * "promotion to all consignors" means exactly the same set as the matching
 * content-feed post.
 *
 * Server-only (reads the database). TAG targeting yields no one until tags
 * land (§5 spec section pending).
 */

export interface Recipient { email: string; name: string; kind?: Kind; id?: string; }
type Kind = "customer" | "consignor" | "staff";

/** The audience's emails (de-duplicated). */
export async function resolveAudienceRecipients(storeId: string, target: AudienceTarget): Promise<Recipient[]> {
  return (await resolveAudienceDetail(storeId, target)).recipients;
}

/**
 * The audience in full: the de-duplicated emails, plus the people left out
 * because their email box is empty or has no "@" (for the Email blast check).
 */
export async function resolveAudienceDetail(storeId: string, target: AudienceTarget): Promise<{
  recipients: Recipient[];
  unusable: Recipient[];
  /** People who clicked "Unsubscribe" — left out of every blast. */
  unsubscribed: Recipient[];
  noEmail: { customers: number; consignors: number; staff: number };
}> {
  const out = new Map<string, Recipient>();
  const unusable: Recipient[] = [];
  const noEmail = { customers: 0, consignors: 0, staff: 0 };
  let kind: Kind = "staff";
  let id: string | undefined;
  const add = (email?: string | null, name?: string) => {
    const trimmed = (email || "").trim();
    if (!trimmed) { noEmail[kind === "customer" ? "customers" : kind === "consignor" ? "consignors" : "staff"]++; return; }
    const key = trimmed.toLowerCase();
    if (!key.includes("@")) { unusable.push({ email: trimmed, name: name || "", kind, id }); return; }
    if (out.has(key)) return;
    out.set(key, { email: trimmed, name: name || "", kind, id });
  };

  const scope = target.scope;
  const wantStaff = scope === "EVERYONE" || scope === "ALL_INTERNAL" || scope === "INTERNAL_ROLE";
  const wantConsignors = scope === "EVERYONE" || scope === "ALL_CONSIGNORS";
  const wantCustomers = scope === "EVERYONE" || scope === "ALL_CUSTOMERS";

  if (wantStaff) {
    const users = await db.user.findMany({ where: { storeId, active: true }, select: { id: true, email: true, name: true, role: true } });
    kind = "staff";
    for (const u of users) {
      id = u.id;
      if (scope === "INTERNAL_ROLE") {
        const role = DB_ROLE_TO_INTERNAL[String(u.role)] || "associate";
        if (role !== target.role) continue;
      }
      add(u.email, u.name || undefined);
    }
  }
  if (wantConsignors) {
    const cs = await db.consignor.findMany({ where: { storeId }, select: { id: true, email: true, firstName: true, lastName: true } });
    kind = "consignor";
    for (const c of cs) { id = c.id; add(c.email, `${c.firstName} ${c.lastName}`.trim()); }
  }
  if (wantCustomers) {
    const cs = await db.customer.findMany({ where: { storeId }, select: { id: true, email: true, firstName: true, lastName: true } });
    kind = "customer";
    for (const c of cs) { id = c.id; add(c.email, `${c.firstName} ${c.lastName}`.trim()); }
  }

  if (scope === "TAG" && target.tag) {
    const { consignorIds, customerIds } = await peopleWithTag(storeId, target.tag);
    if (consignorIds.length) {
      const cs = await db.consignor.findMany({ where: { id: { in: consignorIds }, storeId }, select: { id: true, email: true, firstName: true, lastName: true } });
      kind = "consignor";
      for (const c of cs) { id = c.id; add(c.email, `${c.firstName} ${c.lastName}`.trim()); }
    }
    if (customerIds.length) {
      const cs = await db.customer.findMany({ where: { id: { in: customerIds }, storeId }, select: { id: true, email: true, firstName: true, lastName: true } });
      kind = "customer";
      for (const c of cs) { id = c.id; add(c.email, `${c.firstName} ${c.lastName}`.trim()); }
    }
  }

  const unsub = await unsubscribedEmails(storeId);
  const all = Array.from(out.values());
  return {
    recipients: all.filter((r) => !unsub.has(r.email.trim().toLowerCase())),
    unusable,
    unsubscribed: all.filter((r) => unsub.has(r.email.trim().toLowerCase())),
    noEmail,
  };
}
