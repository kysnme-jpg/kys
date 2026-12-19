import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkUnsubscribeToken, setUnsubscribed } from "@/lib/unsubscribe";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

// POST /api/unsubscribe?s=<store>&e=<email>&t=<signature> — public.
// From the /unsubscribe page (a form, with action=unsubscribe|resubscribe) or a
// mail app's one-click "Unsubscribe" button (RFC 8058). The signature ties the
// link to one address, so nobody can unsubscribe someone else.
export async function POST(req: NextRequest) {
  if (!rateLimit(`unsub:${clientIp(req)}`, 60, 60 * 60 * 1000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const q = req.nextUrl.searchParams;
  const form = await req.formData().catch(() => null);
  const get = (k: string) => String(form?.get(k) ?? q.get(k) ?? "");
  const storeId = get("s"), email = get("e").trim().toLowerCase(), token = get("t");
  const action = get("action") === "resubscribe" ? "resubscribe" : "unsubscribe";
  if (!storeId || !email || !checkUnsubscribeToken(storeId, email, token)) return NextResponse.json({ error: "This link isn't valid." }, { status: 400 });
  const store = await db.store.findUnique({ where: { id: storeId }, select: { id: true } });
  if (!store) return NextResponse.json({ error: "This link isn't valid." }, { status: 400 });

  await setUnsubscribed(storeId, email, action === "unsubscribe");
  // From the page: go back to it with the result. From a mail app: just OK.
  if (form?.get("from") === "page") {
    const back = new URLSearchParams({ s: storeId, e: email, t: token, done: action === "unsubscribe" ? "unsubscribed" : "resubscribed" });
    // A relative Location, so it works behind the host's proxy.
    return new NextResponse(null, { status: 303, headers: { Location: `/unsubscribe?${back}` } });
  }
  return NextResponse.json({ ok: true, unsubscribed: action === "unsubscribe" });
}
