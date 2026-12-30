import { db } from "@/lib/db";
import { ACCESSORIES_SLUGS } from "@/lib/site-content";
import type { ShopDepartment } from "@/lib/site";

// What the public website shows: active items marked "List on public online shop".

export const PER_PAGE = 12;

export type ShopCard = {
  id: string; title: string; brand: string | null; size: string | null; price: number;
  retailPrice: number | null; photo: string | null; createdAt: Date;
};

const cardSelect = { id: true, title: true, brand: true, size: true, price: true, retailPrice: true, photoUrls: true, createdAt: true } as const;
const toCard = (i: { id: string; title: string; brand: string | null; size: string | null; price: number; retailPrice: number | null; photoUrls: string[]; createdAt: Date }): ShopCard => ({
  id: i.id, title: i.title, brand: i.brand, size: i.size, price: i.price, retailPrice: i.retailPrice, photo: i.photoUrls[0] || null, createdAt: i.createdAt,
});

/** "63% off retail" when the retail price is meaningfully higher. */
export function savings(price: number, retail: number | null | undefined): number | null {
  if (!retail || retail <= price) return null;
  const pct = Math.round((1 - price / retail) * 100);
  return pct >= 5 ? pct : null;
}

export async function newArrivals(storeId: string, take = 8): Promise<ShopCard[]> {
  const items = await db.item.findMany({
    where: { storeId, status: "ACTIVE", listedOnline: true },
    select: cardSelect,
    orderBy: [{ featuredOnline: "desc" }, { createdAt: "desc" }],
    take,
  });
  return items.map(toCard);
}

export type ShopFilter = {
  dept?: string; cat?: string; collection?: string; size?: string; sg?: string; q?: string;
  /** For collection=luxury: the designer names (Website → Shop settings). */
  luxuryBrands?: string[];
  /** For collection=luxury: also any item at or above this price (0 = off). */
  luxuryMinPrice?: number;
  sort?: "newest" | "price-asc" | "price-desc" | "savings"; page?: number;
};

/** Which category ids a filter covers (null = everything). */
export function categoryScope(departments: ShopDepartment[], f: ShopFilter): { ids: string[] | null; label: string; deptSlug?: string } {
  if (f.cat) {
    for (const d of departments) {
      const c = d.categories.find((x) => x.slug === f.cat);
      if (c) return { ids: [c.id], label: c.name, deptSlug: d.slug };
    }
  }
  if (f.collection === "luxury") return { ids: null, label: "Luxury" };
  if (f.collection === "accessories") {
    const ids = departments.flatMap((d) => d.categories.filter((c) => ACCESSORIES_SLUGS.includes(c.slug)).map((c) => c.id));
    return { ids, label: "Shoes & Accessories" };
  }
  if (f.dept) {
    const d = departments.find((x) => x.slug === f.dept);
    if (d) return { ids: d.categories.map((c) => c.id), label: d.name, deptSlug: d.slug };
  }
  return { ids: null, label: "New arrivals" };
}

/**
 * Luxury: items whose brand (or title) names a designer on the list, plus any
 * item priced at or above minPrice — e.g. a $350 Coach bag.
 */
export function luxuryWhere(brands: string[], minPrice = 0) {
  const names = [...new Set(brands.map((b) => b.trim()).filter(Boolean))];
  const or: object[] = names.flatMap((b) => [
    { brand: { contains: b, mode: "insensitive" as const } },
    { title: { contains: b, mode: "insensitive" as const } },
  ]);
  if (minPrice > 0) or.push({ price: { gte: minPrice } });
  return or.length ? { OR: or } : { id: { in: [] as string[] } };
}

export async function shopItems(storeId: string, departments: ShopDepartment[], f: ShopFilter) {
  const scope = categoryScope(departments, f);
  const q = (f.q || "").trim().slice(0, 80);
  const and: object[] = [];
  if (q) and.push({ OR: [
    { title: { contains: q, mode: "insensitive" as const } },
    { brand: { contains: q, mode: "insensitive" as const } },
    { description: { contains: q, mode: "insensitive" as const } },
  ] });
  if (f.collection === "luxury") and.push(luxuryWhere(f.luxuryBrands || [], f.luxuryMinPrice || 0));
  const base = {
    storeId,
    status: "ACTIVE" as const,
    listedOnline: true,
    ...(scope.ids ? { categoryId: { in: scope.ids } } : {}),
    ...(and.length ? { AND: and } : {}),
  };
  const groups = sizeGroupCategories(departments);
  const where = f.size ? await sizeWhere(base, scope.ids, f.size, f.sg ? groups[f.sg] : undefined) : base;
  const page = Math.max(1, Math.min(500, f.page || 1));

  if (f.sort === "savings") {
    // Biggest savings needs both prices; sort in memory (the online shop is small).
    const all = (await db.item.findMany({ where, select: cardSelect, take: 2000 })).map(toCard);
    all.sort((a, b) => (savings(b.price, b.retailPrice) ?? 0) - (savings(a.price, a.retailPrice) ?? 0) || +b.createdAt - +a.createdAt);
    const sizes = await sizesFor(base, departments);
    return { scope, total: all.length, page, items: all.slice((page - 1) * PER_PAGE, page * PER_PAGE), sizes };
  }

  const orderBy = f.sort === "price-asc" ? { price: "asc" as const } : f.sort === "price-desc" ? { price: "desc" as const } : { createdAt: "desc" as const };
  const [total, items, sizes] = await Promise.all([
    db.item.count({ where }),
    db.item.findMany({ where, select: cardSelect, orderBy, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    sizesFor(base, departments),
  ]);
  return { scope, total, page, items: items.map(toCard), sizes };
}

// ─── Sizes ──────────────────────────────────────────────────────────────────
// Sizes are typed by hand ("3xl", "3XL", "XXL", "Medium"…), so the shop shows one
// tidy chip per size — grouped (women's, men's, shoes…) and in a sensible order —
// and a chip matches every spelling of that size.

import { canonicalSize, compareSizes } from "@/lib/sizes";
export { canonicalSize, compareSizes };

export const SIZE_GROUPS: [key: string, label: string][] = [
  ["women", "Women's clothing"], ["men", "Men's clothing"], ["wshoes", "Women's shoes"], ["mshoes", "Men's shoes & accessories"], ["acc", "Accessories"], ["other", "Other"],
];

/** Which category ids belong to each size group. */
export function sizeGroupCategories(departments: ShopDepartment[]): Record<string, string[]> {
  const out: Record<string, string[]> = { women: [], men: [], wshoes: [], mshoes: [], acc: [] };
  for (const d of departments) for (const c of d.categories) {
    const key = c.slug === "women-shoes-boots" ? "wshoes" : c.slug === "men-shoes-accessories" ? "mshoes"
      : c.slug === "women-accessories" || c.slug === "women-fine-jewelry" ? "acc" : d.slug === "men" ? "men" : d.slug === "women" ? "women" : null;
    if (key) out[key].push(c.id);
  }
  return out;
}

async function sizeWhere(base: Record<string, unknown>, scopeIds: string[] | null, size: string, groupIds?: string[]) {
  const ids = groupIds ? (scopeIds ? groupIds.filter((id) => scopeIds.includes(id)) : groupIds) : null;
  const scoped = { ...base, ...(ids ? { categoryId: { in: ids } } : {}) };
  const raws = (await db.item.groupBy({ by: ["size"], where: { ...scoped, size: { not: null } } }))
    .map((r) => r.size!)
    .filter((r) => canonicalSize(r) === size);
  return { ...scoped, size: { in: raws.length ? raws : [size] } };
}

export type SizeGroup = { key: string; label: string; sizes: string[] };

async function sizesFor(where: object, departments: ShopDepartment[]): Promise<SizeGroup[]> {
  const rows = await db.item.groupBy({ by: ["size", "categoryId"], where: { ...where, size: { not: null } } });
  const groups = sizeGroupCategories(departments);
  const groupOf = (catId: string | null) => Object.entries(groups).find(([, ids]) => catId && ids.includes(catId))?.[0] ?? "other";
  const found: Record<string, Set<string>> = {};
  for (const r of rows) {
    const c = canonicalSize(r.size || "");
    if (!c) continue;
    (found[groupOf(r.categoryId)] ??= new Set()).add(c);
  }
  return SIZE_GROUPS.filter(([k]) => found[k]?.size).map(([key, label]) => ({ key, label, sizes: [...found[key]].sort(compareSizes).slice(0, 40) }));
}

/** Item counts per category, for the shop sidebar. */
export async function categoryCounts(storeId: string): Promise<Record<string, number>> {
  const rows = await db.item.groupBy({ by: ["categoryId"], where: { storeId, status: "ACTIVE", listedOnline: true }, _count: true });
  const out: Record<string, number> = {};
  for (const r of rows) if (r.categoryId) out[r.categoryId] = r._count;
  return out;
}
