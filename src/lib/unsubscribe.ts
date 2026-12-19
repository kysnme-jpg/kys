import { createHmac, timingSafeEqual } from "crypto";
import { db } from "@/lib/db";

// "Unsubscribe" links in email blasts. Each link is signed for one address, so
// nobody can unsubscribe someone else by editing the link.

const secret = () => process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "unsubscribe";
const norm = (email: string) => email.trim().toLowerCase();

export function unsubscribeToken(storeId: string, email: string): string {
  return createHmac("sha256", secret()).update(`unsub|${storeId}|${norm(email)}`).digest("base64url").slice(0, 32);
}

export function checkUnsubscribeToken(storeId: string, email: string, token: string): boolean {
  const want = Buffer.from(unsubscribeToken(storeId, email));
  const got = Buffer.from(String(token || ""));
  return want.length === got.length && timingSafeEqual(want, got);
}

export function unsubscribeUrl(baseUrl: string, storeId: string, email: string): string {
  const q = new URLSearchParams({ s: storeId, e: norm(email), t: unsubscribeToken(storeId, email) });
  return `${baseUrl.replace(/\/+$/, "")}/unsubscribe?${q}`;
}

export async function unsubscribedEmails(storeId: string): Promise<Set<string>> {
  const rows = await db.emailUnsubscribe.findMany({ where: { storeId }, select: { email: true } });
  return new Set(rows.map((r) => r.email));
}

export async function setUnsubscribed(storeId: string, email: string, unsubscribed: boolean): Promise<void> {
  const e = norm(email);
  if (unsubscribed) await db.emailUnsubscribe.upsert({ where: { storeId_email: { storeId, email: e } }, update: {}, create: { storeId, email: e } });
  else await db.emailUnsubscribe.deleteMany({ where: { storeId, email: e } });
}
