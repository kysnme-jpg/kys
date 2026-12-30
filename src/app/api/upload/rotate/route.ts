import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { randomUUID } from "crypto";
import { readFile, writeFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { z } from "zod";
import { resolveWithinUploads } from "@/lib/storage";

export const runtime = "nodejs";

const schema = z.object({ url: z.string().min(1).max(500), degrees: z.union([z.literal(90), z.literal(-90), z.literal(180)]) });

// POST /api/upload/rotate { url: "/api/photos/<store>/<file>", degrees: 90 | -90 | 180 }
// Turns a photo and saves it as a NEW file (photos are cached for a year, so the
// old address would keep showing the old picture). Returns the new URL; the item
// uses it once the form is saved. 90 = clockwise.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const storeId = (session.user as any).storeId as string;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { url, degrees } = parsed.data;

  let pathname: string;
  try { pathname = decodeURIComponent(new URL(url, "http://local").pathname); } catch { return NextResponse.json({ error: "Invalid photo address" }, { status: 400 }); }
  const segments = pathname.startsWith("/api/photos/") ? pathname.slice("/api/photos/".length).split("/").filter(Boolean) : [];
  const ext = (segments.at(-1)?.split(".").pop() || "").toLowerCase();
  // Only this store's own uploaded photos.
  if (segments.length < 2 || segments[0] !== storeId || !["jpg", "jpeg", "png", "webp"].includes(ext)) {
    return NextResponse.json({ error: "This photo can't be rotated here — upload it again and rotate the new copy." }, { status: 400 });
  }
  const file = resolveWithinUploads(segments);
  if (!file) return NextResponse.json({ error: "Invalid photo address" }, { status: 400 });

  let input: Buffer;
  try { input = await readFile(file); } catch { return NextResponse.json({ error: "Photo not found" }, { status: 404 }); }

  try {
    // First apply any phone rotation info (so it turns from what you see), then turn it.
    const upright = await sharp(input, { failOn: "none" }).rotate().toBuffer();
    const turned = sharp(upright).rotate(degrees);
    const buffer =
      ext === "png" ? await turned.png({ compressionLevel: 9 }).toBuffer()
      : ext === "webp" ? await turned.webp({ quality: 85 }).toBuffer()
      : await turned.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
    const filename = `${randomUUID()}.${ext === "jpeg" ? "jpg" : ext}`;
    await writeFile(path.join(path.dirname(file), filename), buffer);
    const rel = [...segments.slice(0, -1), filename].join("/");
    return NextResponse.json({ url: `/api/photos/${rel}`, path: rel });
  } catch {
    return NextResponse.json({ error: "Couldn't rotate this photo" }, { status: 500 });
  }
}
