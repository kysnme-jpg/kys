// A small in-memory limiter for public forms (per server instance). Enough to
// stop a script hammering the website's sign-up and request forms.

const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  b.count++;
  return true;
}

/**
 * The visitor's address as our own proxy saw it. The left-most X-Forwarded-For
 * entries can be typed by the visitor, so use X-Real-IP, else the last entry
 * (added by the hosting proxy in front of the app).
 */
export function clientIp(req: { headers: { get(name: string): string | null } }): string {
  const real = (req.headers.get("x-real-ip") || "").trim();
  if (real) return real;
  const chain = (req.headers.get("x-forwarded-for") || "").split(",").map((s) => s.trim()).filter(Boolean);
  return chain[chain.length - 1] || "unknown";
}
