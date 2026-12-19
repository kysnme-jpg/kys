import { NextRequest, NextResponse } from "next/server";
import { requirePermission, PERMISSIONS } from "@/lib/authz";
import { resolveAudienceRecipients, resolveAudienceDetail } from "@/lib/audience-recipients";
import { validateAudience, type AudienceScope } from "@/lib/posts";
import { excludedEmails } from "@/lib/email-blasts";

export const runtime = "nodejs";

// How many people an audience reaches (live count for the composer). CONTENT_ADMIN.
export async function GET(req: NextRequest) {
  const g = await requirePermission(req, PERMISSIONS.CONTENT_ADMIN);
  if (!g.ok) return g.res;

  const sp = new URL(req.url).searchParams;
  const target = { scope: sp.get("scope") as AudienceScope, role: sp.get("role"), tag: sp.get("tag") };
  const err = validateAudience(target);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const { recipients, unsubscribed } = await resolveAudienceDetail(g.actor.storeId, target);
  return NextResponse.json({
    count: recipients.length,
    unsubscribed: unsubscribed.length,
    sample: recipients.slice(0, 5).map((r) => r.email),
  });
}

// POST — the same count, leaving out people who already got an earlier blast
// ({ scope, role, tag, excludeBlastId?, excludeEmails? }).
export async function POST(req: NextRequest) {
  const g = await requirePermission(req, PERMISSIONS.CONTENT_ADMIN);
  if (!g.ok) return g.res;
  const body = await req.json().catch(() => ({}));
  const target = { scope: body.scope as AudienceScope, role: body.role ?? null, tag: body.tag ?? null };
  const err = validateAudience(target);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const exclude = await excludedEmails(g.actor.storeId, body.excludeBlastId, body.excludeEmails);
  if (exclude === "bad-blast") return NextResponse.json({ error: "That earlier blast wasn't found." }, { status: 400 });
  const all = await resolveAudienceRecipients(g.actor.storeId, target);
  const count = all.filter((r) => !exclude.has(r.email.trim().toLowerCase())).length;
  return NextResponse.json({ count, leftOut: all.length - count });
}
