import { createHash } from "crypto";
import { db } from "@/lib/db";

// Website → Visitors: a private, cookie-free visitor count for the public
// website. Each page view is stored with the page, and — on the first page of a
// visit — where the visitor came from and their device type. No IP address or
// cookie is kept: `visitor` is a hash of (secret, date, IP, browser) that changes
// daily, so a person counts once per day and can't be followed across days.

const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|headless|lighthouse|pingdom|monitor|uptime|curl|wget|python|node-fetch|axios|go-http|java\//i;
export const isBot = (ua: string) => !ua || BOT_RE.test(ua);

export function deviceOf(ua: string): "Mobile" | "Tablet" | "Desktop" {
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(ua)) return "Tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "Mobile";
  return "Desktop";
}

const SOURCES: [RegExp, string][] = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, "Facebook"],
  [/(^|\.)(instagram\.com)$/, "Instagram"],
  [/(^|\.)(tiktok\.com)$/, "TikTok"],
  [/(^|\.)yelp\./, "Yelp"],
  [/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/, "Pinterest"],
  [/(^|\.)(bing\.com|duckduckgo\.com|search\.yahoo\.com|yahoo\.com|ecosia\.org)$/, "Other search"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "X (Twitter)"],
  [/(^|\.)(mail\.|outlook\.|gmail\.)/, "Email"],
];

/** Where a visit came from: a ?utm_source= tag wins, then the referring site. */
export function sourceOf(referrerHost: string | null, utmSource?: string | null, ownHosts: string[] = []): string {
  const utm = (utmSource || "").trim().toLowerCase();
  if (utm) {
    for (const name of ["google", "facebook", "instagram", "tiktok", "yelp", "pinterest", "email"]) {
      if (utm.includes(name)) return name === "tiktok" ? "TikTok" : name[0].toUpperCase() + name.slice(1);
    }
    if (utm === "fb" || utm === "ig") return utm === "fb" ? "Facebook" : "Instagram";
  }
  const host = (referrerHost || "").toLowerCase().replace(/^www\./, "");
  if (!host || ownHosts.some((h) => h.replace(/^www\./, "") === host)) return "Direct";
  for (const [re, name] of SOURCES) if (re.test(host)) return name;
  return "Other websites";
}

/** YYYY-MM-DD in the store's time zone. */
export function localDay(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function visitorHash(day: string, ip: string, ua: string): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "site-visits";
  return createHash("sha256").update(`${secret}|${day}|${ip}|${ua}`).digest("hex").slice(0, 20);
}

export async function recordVisit(input: {
  storeId: string; timeZone: string; ip: string; ua: string; path: string;
  entry: boolean; referrerHost: string | null; utmSource: string | null; ownHosts: string[];
}) {
  const day = localDay(new Date(), input.timeZone);
  const item = /^\/item\/([A-Za-z0-9_-]{6,40})$/.exec(input.path);
  await db.siteVisit.create({
    data: {
      storeId: input.storeId,
      day: new Date(`${day}T00:00:00Z`),
      visitor: visitorHash(day, input.ip, input.ua),
      path: input.path,
      itemId: item ? item[1] : null,
      source: input.entry ? sourceOf(input.referrerHost, input.utmSource, input.ownHosts) : null,
      referrer: input.entry ? (input.referrerHost || null) : null,
      device: input.entry ? deviceOf(input.ua) : null,
    },
  });
  // Keep about 13 months.
  if (Math.random() < 0.01) {
    await db.siteVisit.deleteMany({ where: { storeId: input.storeId, day: { lt: new Date(Date.now() - 400 * 86400000) } } });
  }
}

const PAGE_NAMES: Record<string, string> = {
  "/": "Home", "/shop": "Shop", "/about": "About", "/services": "Services", "/consign": "Consign with us",
  "/events": "Events", "/gallery": "Gallery", "/policies": "Policies", "/sponsorship": "Sponsorship", "/testimonials": "Testimonials",
};

export type VisitStats = {
  days: number;
  daily: { day: string; visitors: number; views: number }[];
  visitors: number; views: number; previousVisitors: number;
  today: { visitors: number; views: number };
  pages: { label: string; path: string; views: number }[];
  items: { id: string; title: string; views: number }[];
  sources: { name: string; visitors: number }[];
  devices: { name: string; visitors: number }[];
};

export async function visitStats(storeId: string, timeZone: string, days: number): Promise<VisitStats> {
  const todayStr = localDay(new Date(), timeZone);
  const today = new Date(`${todayStr}T00:00:00Z`);
  const from = new Date(today.getTime() - (days - 1) * 86400000);
  const prevFrom = new Date(from.getTime() - days * 86400000);

  const [rows, prev, pages, items, sources, devices] = await Promise.all([
    db.$queryRaw<{ day: Date; visitors: number; views: number }[]>`
      SELECT "day", COUNT(DISTINCT "visitor")::int AS visitors, COUNT(*)::int AS views
      FROM "SiteVisit" WHERE "storeId" = ${storeId} AND "day" >= ${from} GROUP BY "day"`,
    db.$queryRaw<{ visitors: number }[]>`
      SELECT COUNT(DISTINCT ("day", "visitor"))::int AS visitors
      FROM "SiteVisit" WHERE "storeId" = ${storeId} AND "day" >= ${prevFrom} AND "day" < ${from}`,
    db.siteVisit.groupBy({ by: ["path"], where: { storeId, day: { gte: from }, itemId: null }, _count: { _all: true }, orderBy: { _count: { path: "desc" } }, take: 10 }),
    db.siteVisit.groupBy({ by: ["itemId"], where: { storeId, day: { gte: from }, itemId: { not: null } }, _count: { _all: true }, orderBy: { _count: { itemId: "desc" } }, take: 10 }),
    db.siteVisit.groupBy({ by: ["source"], where: { storeId, day: { gte: from }, source: { not: null } }, _count: { _all: true }, orderBy: { _count: { source: "desc" } } }),
    db.siteVisit.groupBy({ by: ["device"], where: { storeId, day: { gte: from }, device: { not: null } }, _count: { _all: true }, orderBy: { _count: { device: "desc" } } }),
  ]);

  const byDay = new Map(rows.map((r) => [new Date(r.day).toISOString().slice(0, 10), r]));
  const daily = Array.from({ length: days }, (_, i) => {
    const d = new Date(from.getTime() + i * 86400000).toISOString().slice(0, 10);
    const r = byDay.get(d);
    return { day: d, visitors: r?.visitors ?? 0, views: r?.views ?? 0 };
  });
  const titles = new Map(
    (await db.item.findMany({ where: { storeId, id: { in: items.map((i) => i.itemId!) } }, select: { id: true, title: true } })).map((i) => [i.id, i.title]),
  );
  const t = byDay.get(todayStr);
  return {
    days,
    daily,
    visitors: daily.reduce((s, d) => s + d.visitors, 0),
    views: daily.reduce((s, d) => s + d.views, 0),
    previousVisitors: prev[0]?.visitors ?? 0,
    today: { visitors: t?.visitors ?? 0, views: t?.views ?? 0 },
    pages: pages.map((p) => ({ path: p.path, label: PAGE_NAMES[p.path] || p.path, views: p._count._all })),
    items: items.map((i) => ({ id: i.itemId!, title: titles.get(i.itemId!) || "(item removed)", views: i._count._all })),
    sources: sources.map((s) => ({ name: s.source!, visitors: s._count._all })),
    devices: devices.map((d) => ({ name: d.device!, visitors: d._count._all })),
  };
}
