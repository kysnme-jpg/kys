import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { safeMediaUrl } from "@/lib/site-content";

export const runtime = "nodejs";

const schema = z.object({
  title: z.string().trim().min(1, "Add a title").max(120),
  description: z.string().trim().max(1000).optional().default(""),
  mediaUrl: z.string(),
  mediaType: z.enum(["IMAGE", "VIDEO"]).default("IMAGE"),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
});

// GET /api/site/gallery — every gallery post, newest first (staff).
export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const storeId = (session.user as any).storeId;
  const posts = await db.galleryPost.findMany({ where: { storeId }, orderBy: [{ eventDate: "desc" }, { createdAt: "desc" }] });
  return NextResponse.json({ posts });
}

// POST /api/site/gallery — add a photo or video to the website gallery (staff).
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const storeId = (session.user as any).storeId;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
  const mediaUrl = safeMediaUrl(parsed.data.mediaUrl);
  if (!mediaUrl) return NextResponse.json({ error: "Upload a photo or video first." }, { status: 400 });

  const post = await db.galleryPost.create({
    data: {
      storeId,
      title: parsed.data.title,
      description: parsed.data.description || null,
      mediaUrl,
      mediaType: parsed.data.mediaType,
      eventDate: parsed.data.eventDate ? new Date(`${parsed.data.eventDate}T00:00:00.000Z`) : null,
      status: "PUBLISHED",
    },
  });
  return NextResponse.json({ post }, { status: 201 });
}
