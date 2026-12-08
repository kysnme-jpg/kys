import path from "path";
import { readdir, stat, readFile, writeFile, rename, statfs, unlink } from "fs/promises";
import sharp from "sharp";
import { UPLOAD_ROOT } from "@/lib/storage";
import { shrinkImage, MAX_EDGE, SHRINK_MIN_BYTES } from "@/lib/image-shrink";

// Settings → Photo storage: how full the uploads volume is, and a one-click
// "Shrink photos" that resizes photos uploaded before automatic shrinking
// existed. Each file is shrunk in place (same name, same type) so every link to
// it keeps working; files already tried are remembered in .shrink-done.json.

const IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp"]);
const VIDEO_EXT = new Set(["mp4", "webm", "mov"]);
const DONE_FILE = ".shrink-done.json";
/** A photo this big is worth shrinking even if it's already ≤ MAX_EDGE wide. */
const BIG_BYTES = 1.5 * 1024 * 1024;

type Bucket = { count: number; bytes: number };
export type StorageReport = {
  volume: { usedBytes: number; totalBytes: number } | null;
  photos: Bucket;
  videos: Bucket;
  other: Bucket;
  shrinkable: Bucket;
};

const storeDir = (storeId: string) => path.join(UPLOAD_ROOT, storeId);
const extOf = (name: string) => name.split(".").pop()?.toLowerCase() || "";

async function readDone(dir: string): Promise<Set<string>> {
  try { return new Set(JSON.parse(await readFile(path.join(dir, DONE_FILE), "utf8"))); } catch { return new Set(); }
}
async function writeDone(dir: string, done: Set<string>) {
  await writeFile(path.join(dir, DONE_FILE), JSON.stringify([...done]));
}

async function listFiles(dir: string): Promise<{ name: string; size: number }[]> {
  let names: string[];
  try { names = await readdir(dir); } catch { return []; }
  const out: { name: string; size: number }[] = [];
  for (const name of names) {
    if (name.startsWith(".")) continue;
    try {
      const st = await stat(path.join(dir, name));
      if (st.isFile()) out.push({ name, size: st.size });
    } catch { /* vanished */ }
  }
  return out;
}

async function needsShrink(dir: string, f: { name: string; size: number }, done: Set<string>): Promise<boolean> {
  if (!IMAGE_EXT.has(extOf(f.name)) || done.has(f.name) || f.size <= SHRINK_MIN_BYTES) return false;
  if (f.size > BIG_BYTES) return true;
  try {
    const m = await sharp(path.join(dir, f.name)).metadata();
    return Math.max(m.width || 0, m.height || 0) > MAX_EDGE;
  } catch { return false; }
}

async function volumeUsage(): Promise<StorageReport["volume"]> {
  const mount = process.env.RAILWAY_VOLUME_MOUNT_PATH || process.env.UPLOAD_DIR;
  if (!mount) return null;
  try {
    const s = await statfs(mount);
    const total = s.blocks * s.bsize;
    return { totalBytes: total, usedBytes: total - s.bfree * s.bsize };
  } catch { return null; }
}

export async function storageReport(storeId: string): Promise<StorageReport> {
  const dir = storeDir(storeId);
  const files = await listFiles(dir);
  const done = await readDone(dir);
  const r: StorageReport = {
    volume: await volumeUsage(),
    photos: { count: 0, bytes: 0 }, videos: { count: 0, bytes: 0 }, other: { count: 0, bytes: 0 }, shrinkable: { count: 0, bytes: 0 },
  };
  for (const f of files) {
    const ext = extOf(f.name);
    const b = IMAGE_EXT.has(ext) || ext === "gif" ? r.photos : VIDEO_EXT.has(ext) ? r.videos : r.other;
    b.count++; b.bytes += f.size;
    if (await needsShrink(dir, f, done)) { r.shrinkable.count++; r.shrinkable.bytes += f.size; }
  }
  return r;
}

/** Shrink saved photos for up to `budgetMs`; call again while `remaining` > 0. */
export async function shrinkSavedPhotos(storeId: string, budgetMs = 20000) {
  const started = Date.now();
  const dir = storeDir(storeId);
  const done = await readDone(dir);
  const todo: { name: string; size: number }[] = [];
  for (const f of await listFiles(dir)) if (await needsShrink(dir, f, done)) todo.push(f);

  let shrunk = 0, savedBytes = 0, processed = 0;
  for (const f of todo) {
    if (Date.now() - started > budgetMs) break;
    const file = path.join(dir, f.name);
    const tmp = `${file}.shrinking`;
    try {
      const res = await shrinkImage(await readFile(file), extOf(f.name), { keepFormat: true });
      if (res.changed) {
        await writeFile(tmp, res.buffer);
        await rename(tmp, file); // atomic swap: the photo is never half-written
        shrunk++; savedBytes += f.size - res.buffer.length;
      }
    } catch {
      await unlink(tmp).catch(() => {});
    }
    done.add(f.name);
    processed++;
  }
  await writeDone(dir, done);
  return { shrunk, savedBytes, remaining: todo.length - processed };
}
