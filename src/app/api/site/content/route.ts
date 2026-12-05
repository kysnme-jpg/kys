import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizeSiteContent, WEBSITE_SUBSCRIBER_TAG } from "@/lib/site-content";
import { ensureWebsiteCategories, getSiteContent } from "@/lib/site";
import { smsConfigured } from "@/lib/sms";
import { googleReviewsConfigured } from "@/lib/google-reviews";

export const runtime = "nodejs";

async function staff() {
  const session = await auth();
  if (!session?.user) return null;
  const u = session.user as any;
  return { storeId: u.storeId as string, role: String(u.role || "") };
}
const canEdit = (role: string) => role === "OWNER" || role === "MANAGER";

// GET /api/site/content — the website's editable content plus a few counts.
export async function GET() {
  const s = await staff();
  if (!s) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureWebsiteCategories(s.storeId);
  const [content, newRequests, listedItems, subscribers, pendingGallery] = await Promise.all([
    getSiteContent(s.storeId),
    db.siteRequest.count({ where: { storeId: s.storeId, status: "NEW" } }),
    db.item.count({ where: { storeId: s.storeId, status: "ACTIVE", listedOnline: true } }),
    db.tagAssignment.count({ where: { tag: { storeId: s.storeId, name: WEBSITE_SUBSCRIBER_TAG }, customerId: { not: null } } }),
    db.galleryPost.count({ where: { storeId: s.storeId, status: "PENDING" } }),
  ]);
  return NextResponse.json({
    content,
    canEdit: canEdit(s.role),
    smsConfigured: smsConfigured(),
    googleConfigured: googleReviewsConfigured(),
    counts: { newRequests, listedItems, subscribers, pendingGallery },
  });
}

// PUT /api/site/content — save the website content (owner/manager).
export async function PUT(req: NextRequest) {
  const s = await staff();
  if (!s) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canEdit(s.role)) return NextResponse.json({ error: "Only an owner or manager can change the website." }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const content = normalizeSiteContent(body.content ?? body);
  await db.siteContent.upsert({
    where: { storeId: s.storeId },
    update: { data: content },
    create: { storeId: s.storeId, data: content },
  });
  return NextResponse.json({ content });
}
