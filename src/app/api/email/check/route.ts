import { NextRequest, NextResponse } from "next/server";
import { requirePermission, PERMISSIONS } from "@/lib/authz";
import { resolveAudienceDetail } from "@/lib/audience-recipients";
import { validateAudience, type AudienceScope } from "@/lib/posts";
import { checkEmail } from "@/lib/email-check";

export const runtime = "nodejs";

// GET /api/email/check?scope=… — the Email blast "Email check": who in this
// audience can't be emailed (wrong-looking address, likely typo, no email).
export async function GET(req: NextRequest) {
  const g = await requirePermission(req, PERMISSIONS.CONTENT_ADMIN);
  if (!g.ok) return g.res;
  const sp = new URL(req.url).searchParams;
  const target = { scope: sp.get("scope") as AudienceScope, role: sp.get("role"), tag: sp.get("tag") };
  const err = validateAudience(target);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const { recipients, unusable, noEmail } = await resolveAudienceDetail(g.actor.storeId, target);
  const problems = [...unusable, ...recipients]
    .map((r) => ({ r, c: checkEmail(r.email) }))
    .filter(({ c }) => !c.ok)
    .map(({ r, c }) => ({ name: r.name, email: r.email, kind: r.kind ?? null, id: r.id ?? null, reason: c.ok ? "" : c.reason, suggestion: c.ok ? undefined : c.suggestion }))
    .slice(0, 1000);
  return NextResponse.json({
    total: recipients.length,
    good: recipients.length - problems.filter((p) => p.email.includes("@")).length,
    problems,
    noEmail,
  });
}
