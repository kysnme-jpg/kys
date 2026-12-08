import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { getSiteStore } from "@/lib/site";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isBot, recordVisit } from "@/lib/site-visits";

export const runtime = "nodejs";

const schema = z.object({
  path: z.string().max(200).regex(/^\/[A-Za-z0-9/_-]*$/),
  entry: z.boolean().optional().default(false),
  referrer: z.string().max(500).optional().default(""),
  utm: z.string().max(60).optional().default(""),
});

// POST /api/site/visit — public: the website reports a page view (see site-visits).
// Bots and signed-in staff aren't counted.
export async function POST(req: NextRequest) {
  const ua = req.headers.get("user-agent") || "";
  const ip = clientIp(req);
  if (isBot(ua) || !rateLimit(`visit:${ip}`, 300, 60 * 60 * 1000)) return NextResponse.json({ counted: false });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ counted: false }, { status: 400 });
  if (await auth().catch(() => null)) return NextResponse.json({ counted: false, reason: "staff" });

  const store = await getSiteStore();
  if (!store) return NextResponse.json({ counted: false });
  let referrerHost: string | null = null;
  try { referrerHost = parsed.data.referrer ? new URL(parsed.data.referrer).hostname : null; } catch { /* not a URL */ }
  const ownHosts = [req.headers.get("x-forwarded-host"), req.headers.get("host"), "classicconsigns.com", "www.classicconsigns.com"]
    .filter(Boolean).map((h) => h!.split(":")[0].toLowerCase());

  await recordVisit({
    storeId: store.id, timeZone: store.timezone, ip, ua,
    path: parsed.data.path.replace(/\/+$/, "") || "/",
    entry: parsed.data.entry, referrerHost, utmSource: parsed.data.utm || null, ownHosts,
  });
  return NextResponse.json({ counted: true });
}
