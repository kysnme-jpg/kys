import { cache } from "react";
import { db } from "@/lib/db";
import { normalizeSiteContent, WEBSITE_DEPARTMENTS, type SiteContent } from "@/lib/site-content";

// Server-only helpers for the public website. The platform runs one store, so
// the website shows the first (only) store, like the public booking page.

export type SiteStore = { id: string; name: string; address: string | null; phone: string | null; email: string | null; timezone: string };

export const getSiteStore = cache(async (): Promise<SiteStore | null> => {
  return db.store.findFirst({
    select: { id: true, name: true, address: true, phone: true, email: true, timezone: true },
    orderBy: { createdAt: "asc" },
  });
});

export const getSiteContent = cache(async (storeId: string): Promise<SiteContent> => {
  const row = await db.siteContent.findUnique({ where: { storeId } });
  return normalizeSiteContent(row?.data);
});

/** Make sure the website's Women/Men categories exist (safe to call repeatedly). */
export async function ensureWebsiteCategories(storeId: string): Promise<void> {
  for (const dept of WEBSITE_DEPARTMENTS) {
    const parent = await db.category.upsert({
      where: { storeId_slug: { storeId, slug: dept.slug } },
      update: {},
      create: { storeId, name: dept.name, slug: dept.slug },
    });
    const existing = new Set(
      (await db.category.findMany({ where: { storeId, slug: { in: dept.children.map((c) => c[1]) } }, select: { slug: true } })).map((c) => c.slug),
    );
    const missing = dept.children.filter(([, slug]) => !existing.has(slug));
    if (missing.length) {
      await db.category.createMany({
        data: missing.map(([name, slug]) => ({ storeId, name, slug, parentId: parent.id })),
        skipDuplicates: true,
      });
    }
  }
}

export type ShopDepartment = { name: string; slug: string; categories: { name: string; slug: string; id: string }[] };

/** Departments (top-level categories that have sub-categories) for the shop menus. */
export const getShopDepartments = cache(async (storeId: string): Promise<ShopDepartment[]> => {
  const tops = await db.category.findMany({
    where: { storeId, parentId: null, children: { some: {} } },
    include: { children: { select: { id: true, name: true, slug: true }, orderBy: { name: "asc" } } },
  });
  const order = (slug: string) => {
    const i = WEBSITE_DEPARTMENTS.findIndex((d) => d.slug === slug);
    return i === -1 ? 99 : i;
  };
  return tops
    .sort((a, b) => order(a.slug) - order(b.slug) || a.name.localeCompare(b.name))
    .map((t) => {
      const known = WEBSITE_DEPARTMENTS.find((d) => d.slug === t.slug)?.children.map((c) => c[1]) ?? [];
      const rank = (slug: string) => (known.indexOf(slug) === -1 ? 99 : known.indexOf(slug));
      return {
        name: t.name,
        slug: t.slug,
        categories: [...t.children].sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name)),
      };
    });
});
