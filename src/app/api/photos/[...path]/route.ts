import { NextRequest, NextResponse } from "next/server";
import { createReadStream } from "fs";
import { stat, readFile, writeFile, mkdir } from "fs/promises";
import path from "path";
import { Readable } from "stream";
import sharp from "sharp";
import { resolveWithinUploads, contentTypeFor, UPLOAD_ROOT } from "@/lib/storage";

// ?w=160 or ?w=400 → a small copy of a photo (for printed reports and lists),
// made once and kept in <uploads>/.thumbs so it's instant next time.
const THUMB_WIDTHS = new Set([160, 400]);
async function thumbnail(file: string, rel: string, width: number): Promise<Buffer | null> {
  const out = path.join(UPLOAD_ROOT, ".thumbs", String(width), rel.replace(/\.[^.]+$/, "") + ".jpg");
  try { return await readFile(out); } catch { /* not made yet */ }
  try {
    const buf = await sharp(file, { failOn: "none" }).rotate().resize({ width, height: width, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, buf).catch(() => {});
    return buf;
  } catch { return null; }
}

export const runtime = "nodejs";

// Public: the storefront, website and dashboard render these via <img>/<video>.
// Access is scoped by the unguessable UUID filename rather than auth.
// Supports byte ranges so videos can play and seek (iPhones require it).
export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;

  const resolved = resolveWithinUploads(segments || []);
  if (!resolved) return new NextResponse("Bad request", { status: 400 });

  const w = Number(req.nextUrl.searchParams.get("w"));
  if (THUMB_WIDTHS.has(w) && /\.(jpe?g|png|webp)$/i.test(resolved)) {
    const thumb = await thumbnail(resolved, segments.join("/"), w);
    if (thumb) {
      return new NextResponse(new Uint8Array(thumb), {
        headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
      });
    }
  }

  let size: number;
  try {
    const st = await stat(resolved);
    if (!st.isFile()) return new NextResponse("Not found", { status: 404 });
    size = st.size;
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }

  const headers: Record<string, string> = {
    "Content-Type": contentTypeFor(resolved),
    "Cache-Control": "public, max-age=31536000, immutable",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
  };

  const range = req.headers.get("range");
  const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (m && (m[1] || m[2])) {
    let start: number;
    let end: number;
    if (m[1]) {
      start = Number(m[1]);
      end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    } else {
      // "bytes=-N": the last N bytes
      start = Math.max(0, size - Number(m[2]));
      end = size - 1;
    }
    if (start >= size || start > end) {
      return new NextResponse(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
    }
    const body = Readable.toWeb(createReadStream(resolved, { start, end })) as ReadableStream;
    return new NextResponse(body, {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }

  const body = Readable.toWeb(createReadStream(resolved)) as ReadableStream;
  return new NextResponse(body, { headers: { ...headers, "Content-Length": String(size) } });
}
