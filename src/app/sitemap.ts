import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getBaseUrl } from "@/lib/base-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getBaseUrl();
  const pages = ["", "/shop", "/about", "/services", "/consign", "/events", "/gallery", "/sponsorship", "/testimonials", "/policies", "/book", "/contact"].map((p) => ({
    url: `${base}${p || "/"}`,
    changeFrequency: "weekly" as const,
  }));
  const items = await db.item
    .findMany({ where: { status: "ACTIVE", listedOnline: true }, select: { id: true, updatedAt: true }, orderBy: { createdAt: "desc" }, take: 2000 })
    .catch(() => []);
  return [...pages, ...items.map((i) => ({ url: `${base}/item/${i.id}`, lastModified: i.updatedAt }))];
}
