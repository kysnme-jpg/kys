import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { UPLOAD_ROOT } from "@/lib/storage";
import { shrinkImage } from "@/lib/image-shrink";

export const runtime = "nodejs";

const MB = 1024 * 1024;

// What may be uploaded. Item photos are images; the Website manager can also
// upload videos (gallery), a PDF (consignment agreement) and music.
const KINDS: Record<string, { types: Record<string, string>; max: number; label: string }> = {
  image: { types: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }, max: 25 * MB, label: "JPEG, PNG, WEBP or GIF images (max 25 MB)" },
  video: { types: { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" }, max: 100 * MB, label: "MP4, WEBM or MOV videos (max 100 MB)" },
  pdf: { types: { "application/pdf": "pdf" }, max: 20 * MB, label: "PDF files (max 20 MB)" },
  audio: { types: { "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a" }, max: 25 * MB, label: "MP3 or M4A audio (max 25 MB)" },
};

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

  const kindName = String(formData.get("kind") || "image");
  const kind = KINDS[kindName] ?? KINDS.image;
  const ext = kind.types[file.type];
  if (!ext) return NextResponse.json({ error: `Only ${kind.label} are allowed here` }, { status: 400 });
  if (file.size > kind.max) {
    return NextResponse.json({ error: `File too large — ${kind.label}` }, { status: 400 });
  }

  const storeId = (session.user as any).storeId;

  try {
    const dir = path.join(UPLOAD_ROOT, storeId);
    await mkdir(dir, { recursive: true });

    // Photos are resized to at most 2000px and re-compressed (see image-shrink).
    let buffer: Buffer = Buffer.from(await file.arrayBuffer());
    let savedExt = ext;
    if (kindName === "image" || !KINDS[kindName]) {
      const shrunk = await shrinkImage(buffer, ext);
      buffer = shrunk.buffer;
      savedExt = shrunk.ext;
    }
    const filename = `${randomUUID()}.${savedExt}`;
    await writeFile(path.join(dir, filename), buffer);

    // Relative URL served by /api/photos — domain-independent, works for the
    // dashboard and the public website alike.
    const relPath = `${storeId}/${filename}`;
    return NextResponse.json({ url: `/api/photos/${relPath}`, path: relPath });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Upload failed" }, { status: 500 });
  }
}
