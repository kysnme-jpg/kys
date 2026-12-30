import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getShopDepartments, getSiteContent, getSiteStore } from "@/lib/site";
import { categoryCounts, PER_PAGE, shopItems, SIZE_GROUPS, type ShopFilter } from "@/lib/site-shop";
import { SortSelect } from "@/components/site/sort-select";
import { FilterPanel } from "@/components/site/filter-panel";
import { shortCategoryName } from "@/lib/site-content";
import { ProductCard } from "@/components/site/cards";
import { Sparkles } from "@/components/site/sparkles";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shop", description: "Shop consigned women's and men's fashion, shoes and accessories from Classic Consigns by KYS." };

type SP = { dept?: string; cat?: string; collection?: string; size?: string; sg?: string; q?: string; sort?: string; page?: string };
const SORTS: [ShopFilter["sort"], string][] = [["newest", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["savings", "Biggest savings"]];

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const store = await getSiteStore();
  if (!store) redirect("/setup");

  const departments = await getShopDepartments(store.id);
  const sort = (SORTS.find(([k]) => k === sp.sort)?.[0] ?? "newest") as ShopFilter["sort"];
  const lux = sp.collection === "luxury" ? await getSiteContent(store.id) : null;
  const filter: ShopFilter = { dept: sp.dept, cat: sp.cat, collection: sp.collection, luxuryBrands: lux?.luxuryBrands, luxuryMinPrice: lux?.luxuryMinPrice, size: sp.size, sg: sp.sg, q: sp.q, sort, page: Number(sp.page) || 1 };
  const [{ scope, total, page, items, sizes }, counts] = await Promise.all([shopItems(store.id, departments, filter), categoryCounts(store.id)]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  // Build a link that keeps the current filters, with some changed.
  const href = (changes: Partial<SP>) => {
    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries({ ...sp, ...changes })) if (v) next[k] = String(v);
    if (!("page" in changes)) delete next.page;
    const qs = new URLSearchParams(next).toString();
    return `/shop${qs ? `?${qs}` : ""}`;
  };
  const deptName = departments.find((d) => d.slug === scope.deptSlug)?.name;
  const heading = sp.q ? `Search: “${sp.q}”` : scope.deptSlug && sp.cat ? `${deptName}'s ${shortCategoryName(scope.label)}` : scope.label === "New arrivals" ? "Shop all" : scope.label;
  const first = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;

  return (
    <section className="cc-section" style={{ paddingTop: 40 }}>
      <Sparkles count={8} seed={2} />
      <div className="cc-wrap cc-above">
        <nav aria-label="Breadcrumb" className="cc-muted" style={{ fontSize: 13, letterSpacing: "0.08em" }}>
          <Link href="/">Home</Link> / <Link href="/shop">Shop</Link>
          {deptName && <> / <Link href={`/shop?dept=${scope.deptSlug}`}>{deptName}</Link></>}
          {sp.collection === "luxury" && <> / Luxury</>}
          {sp.cat && <> / {shortCategoryName(scope.label)}</>}
        </nav>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap", margin: "14px 0 32px" }}>
          <div>
            <h1 className="cc-h1">{heading}</h1>
            <p className="cc-lead" style={{ margin: "10px 0 0", fontSize: 16 }}>Gently used — sometimes brand new — and one of a kind. When it&apos;s gone, it&apos;s gone.</p>
          </div>
          <form action="/shop" style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
            {Object.entries(sp).filter(([k, v]) => v && k !== "sort" && k !== "page").map(([k, v]) => <input key={k} type="hidden" name={k} value={String(v)} />)}
            <label className="cc-label" htmlFor="cc-sort">Sort by
              <SortSelect value={sort || "newest"} options={SORTS as [string, string][]} />
            </label>
            <noscript><button type="submit" className="cc-btn cc-btn-outline" style={{ minHeight: 48 }}>Apply</button></noscript>
          </form>
        </div>

        <div style={{ display: "flex", gap: 48, flexWrap: "wrap", alignItems: "flex-start" }}>
          <FilterPanel active={[sp.cat || sp.dept || sp.collection, sp.size, sp.q].filter(Boolean).length}>
            <form action="/shop" role="search" style={{ display: "flex", gap: 8 }}>
              <label className="cc-sr" htmlFor="cc-shop-q">Search the shop</label>
              <input id="cc-shop-q" name="q" type="search" defaultValue={sp.q || ""} className="cc-input" placeholder="Search brands, items…" />
            </form>
            <div>
              <p className="cc-eyebrow" style={{ fontWeight: 600 }}>
                <Link href="/shop?collection=luxury" aria-current={sp.collection === "luxury" ? "page" : undefined} style={{ textDecoration: "none" }}>Luxury</Link>
              </p>
            </div>
            {/* Only sections that have something in them. */}
            {departments.map((d) => ({ ...d, categories: d.categories.filter((c) => counts[c.id] || sp.cat === c.slug) })).filter((d) => d.categories.length).map((d) => (
              <div key={d.slug}>
                <p className="cc-eyebrow" style={{ fontWeight: 600 }}><Link href={`/shop?dept=${d.slug}`} style={{ textDecoration: "none" }}>{d.name}</Link></p>
                <ul className="cc-side-list">
                  {d.categories.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/shop?cat=${c.slug}`} aria-current={sp.cat === c.slug ? "page" : undefined}>
                        {shortCategoryName(c.name)}{counts[c.id] ? ` (${counts[c.id]})` : ""}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {sizes.length > 0 && (
              <div>
                <p className="cc-eyebrow" style={{ fontWeight: 600 }}>Size</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {sizes.map((g) => (
                    <div key={g.key} role="group" aria-label={`${g.label} sizes`}>
                      {sizes.length > 1 && <p className="cc-muted" style={{ margin: "0 0 6px", fontSize: 13 }}>{g.label}</p>}
                      <div className="cc-chips">
                        {g.sizes.map((s) => {
                          const on = sp.size === s && (sizes.length === 1 || sp.sg === g.key);
                          return (
                            <Link key={s} className="cc-chip" href={href(on ? { size: "", sg: "" } : { size: s, sg: sizes.length > 1 ? g.key : "" })} aria-current={on ? "true" : undefined}>{s}</Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </FilterPanel>

          <div style={{ flex: "999 1 560px", minWidth: 0 }}>
            <p className="cc-muted" style={{ margin: "0 0 18px", fontSize: 14 }}>
              {total === 0 ? "Nothing here right now" : `Showing ${first}–${first + items.length - 1} of ${total}`}
              {sp.size && <> · Size {sp.size}{sp.sg ? ` (${SIZE_GROUPS.find(([k]) => k === sp.sg)?.[1] ?? ""})` : ""} (<Link href={href({ size: "", sg: "" })}>clear</Link>)</>}
            </p>
            {items.length ? (
              <div className="cc-grid">{items.map((it) => <ProductCard key={it.id} item={it} />)}</div>
            ) : (
              <div className="cc-box">
                <p className="cc-lead" style={{ margin: 0 }}>New pieces in this section are on their way. Our racks change every week — <Link href="/shop">see everything online</Link> or visit us at the boutique.</p>
              </div>
            )}
            {pages > 1 && (
              <nav className="cc-pager" aria-label="Pages">
                {page > 1 && <Link href={href({ page: String(page - 1) })}>Previous</Link>}
                {Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 2).map((p, i, arr) => (
                  <span key={p} style={{ display: "contents" }}>
                    {i > 0 && p - arr[i - 1] > 1 && <span aria-hidden="true" style={{ border: 0 }}>…</span>}
                    <Link href={href({ page: String(p) })} aria-current={p === page ? "page" : undefined}>{p}</Link>
                  </span>
                ))}
                {page < pages && <Link href={href({ page: String(page + 1) })}>Next</Link>}
              </nav>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
