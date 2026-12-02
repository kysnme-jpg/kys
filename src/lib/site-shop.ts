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
  dept?: string; cat?: string; collection?: string; size?: string; q?: string;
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

export async function shopItems(storeId: string, departments: ShopDepartment[], f: ShopFilter) {
  const scope = categoryScope(departments, f);
  const q = (f.q || "").trim().slice(0, 80);
  const base = {
    storeId,
    status: "ACTIVE" as const,
    listedOnline: true,
    ...(scope.ids ? { categoryId: { in: scope.ids } } : {}),
    ...(q ? { OR: [
      { title: { contains: q, mode: "insensitive" as const } },
      { brand: { contains: q, mode: "insensitive" as const } },
      { description: { contains: q, mode: "insensitive" as const } },
    ] } : {}),
  };
  const where = { ...base, ...(f.size ? { size: { equals: f.size, mode: "insensitive" as const } } : {}) };
  const page = Math.max(1, Math.min(500, f.page || 1));

  if (f.sort === "savings") {
    // Biggest savings needs both prices; sort in memory (the online shop is small).
    const all = (await db.item.findMany({ where, select: cardSelect, take: 2000 })).map(toCard);
    all.sort((a, b) => (savings(b.price, b.retailPrice) ?? 0) - (savings(a.price, a.retailPrice) ?? 0) || +b.createdAt - +a.createdAt);
    const sizes = await sizesFor(base);
    return { scope, total: all.length, page, items: all.slice((page - 1) * PER_PAGE, page * PER_PAGE), sizes };
  }

  const orderBy = f.sort === "price-asc" ? { price: "asc" as const } : f.sort === "price-desc" ? { price: "desc" as const } : { createdAt: "desc" as const };
  const [total, items, sizes] = await Promise.all([
    db.item.count({ where }),
    db.item.findMany({ where, select: cardSelect, orderBy, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    sizesFor(base),
  ]);
  return { scope, total, page, items: items.map(toCard), sizes };
}

async function sizesFor(where: object): Promise<string[]> {
  const rows = await db.item.groupBy({ by: ["size"], where: { ...where, size: { not: null } }, _count: true, orderBy: { _count: { size: "desc" } }, take: 24 });
  return rows.map((r) => (r.size || "").trim()).filter(Boolean);
}

/** Item counts per category, for the shop sidebar. */
export async function categoryCounts(storeId: string): Promise<Record<string, number>> {
  const rows = await db.item.groupBy({ by: ["categoryId"], where: { storeId, status: "ACTIVE", listedOnline: true }, _count: true });
  const out: Record<string, number> = {};
  for (const r of rows) if (r.categoryId) out[r.categoryId] = r._count;
  return out;
}
