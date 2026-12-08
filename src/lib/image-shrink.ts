import sharp from "sharp";

// Phone photos arrive at 3–6 MB each; the website and dashboard never show them
// larger than ~2000px, so they're resized and re-compressed before saving. This
// keeps the Railway volume from filling up. Also applies the phone's rotation and
// drops hidden photo data (EXIF, incl. GPS location).

export const MAX_EDGE = 2000;
const QUALITY = 82;
/** Existing files at or under this size are left alone by "Shrink photos". */
export const SHRINK_MIN_BYTES = 500 * 1024;

export type ShrinkFormat = "jpg" | "png" | "webp";

/**
 * Resize/re-compress an image. `keepFormat` keeps the same file type (used for
 * photos already saved, whose file name can't change); otherwise an opaque PNG
 * becomes a JPEG. Returns the original bytes when shrinking wouldn't help.
 */
export async function shrinkImage(
  input: Buffer,
  ext: string,
  { keepFormat = false }: { keepFormat?: boolean } = {},
): Promise<{ buffer: Buffer; ext: string; changed: boolean }> {
  const fmt = (ext === "jpeg" ? "jpg" : ext) as ShrinkFormat;
  if (!["jpg", "png", "webp"].includes(fmt)) return { buffer: input, ext, changed: false };
  try {
    const img = sharp(input, { failOn: "none" });
    const meta = await img.metadata();
    if ((meta.pages || 1) > 1) return { buffer: input, ext, changed: false }; // animated
    // Already small enough: leave it exactly as uploaded.
    if (input.length <= SHRINK_MIN_BYTES && Math.max(meta.width || 0, meta.height || 0) <= MAX_EDGE) return { buffer: input, ext, changed: false };

    let out: ShrinkFormat = fmt;
    if (fmt === "png" && !keepFormat && !meta.hasAlpha) out = "jpg";

    const pipeline = img
      .rotate() // apply the phone's orientation before EXIF is dropped
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true });
    const buffer =
      out === "jpg" ? await pipeline.jpeg({ quality: QUALITY, mozjpeg: true }).toBuffer()
      : out === "webp" ? await pipeline.webp({ quality: QUALITY }).toBuffer()
      : await pipeline.png({ compressionLevel: 9 }).toBuffer();

    // Already small and well-compressed: keep the original (its rotation info is intact).
    if (buffer.length >= input.length) return { buffer: input, ext, changed: false };
    return { buffer, ext: out, changed: true };
  } catch {
    return { buffer: input, ext, changed: false }; // unreadable image — store as uploaded
  }
}
