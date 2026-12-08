import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSiteStore } from "@/lib/site";
import { savings, newArrivals } from "@/lib/site-shop";
import { shortCategoryName } from "@/lib/site-content";
import { formatCurrency } from "@/lib/utils";
import { todayIn } from "@/lib/day-range";
import { ItemPhotos, RequestForm } from "@/components/site/interactive";
import { ProductCard } from "@/components/site/cards";
import { Sparkles } from "@/components/site/sparkles";
import { CallLine } from "@/components/site/call-line";
import { itemDisplayName, productJsonLd, jsonLd } from "@/lib/site-seo";
import { getBaseUrl } from "@/lib/base-url";

export const dynamic = "force-dynamic";

async function loadItem(id: string) {
  const store = await getSiteStore();
  if (!store) return null;
  const item = await db.item.findFirst({
    where: { id, storeId: store.id, listedOnline: true },
    select: {
      id: true, title: true, brand: true, size: true, color: true, condition: true, description: true, price: true, retailPrice: true,
      photoUrls: true, status: true,
      category: { select: { name: true, slug: true, parent: { select: { name: true, slug: true } } } },
    },
  });
  return item ? { store, item } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const found = await loadItem(id);
  if (!found) return { title: "Item not found" };
  const { item } = found;
  const name = itemDisplayName(item.brand, item.title);
  const description = item.description?.slice(0, 160) || `${name} — ${formatCurrency(item.price)} at Classic Consigns by KYS.`;
  return {
    title: name,
    description,
    alternates: { canonical: `/item/${item.id}` },
    openGraph: { type: "website", siteName: "Classic Consigns by KYS", title: `${name} · ${formatCurrency(item.price)}`, description, url: `/item/${item.id}`, ...(item.photoUrls[0] ? { images: [item.photoUrls[0]] } : {}) },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await loadItem(id);
  if (!found) notFound();
  const { store, item } = found;
  if (!store) redirect("/setup");

  const off = savings(item.price, item.retailPrice);
  const sold = item.status !== "ACTIVE";
  const more = (await newArrivals(store.id, 5)).filter((x) => x.id !== item.id).slice(0, 4);
  const cat = item.category;
  const dept = cat?.parent;

  return (
    <>
      <section className="cc-section" style={{ paddingTop: 36 }}>
        <Sparkles count={8} seed={3} />
        <div className="cc-wrap cc-above">
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(productJsonLd(item, store.name, getBaseUrl())) }} />
          <nav aria-label="Breadcrumb" className="cc-muted" style={{ fontSize: 13, letterSpacing: "0.08em", marginBottom: 24 }}>
            <Link href="/">Home</Link> / <Link href="/shop">Shop</Link>
            {dept && <> / <Link href={`/shop?dept=${dept.slug}`}>{dept.name}</Link></>}
            {cat && <> / <Link href={`/shop?cat=${cat.slug}`}>{shortCategoryName(cat.name)}</Link></>}
          </nav>

          <div style={{ display: "flex", gap: 48, flexWrap: "wrap", alignItems: "flex-start" }}>
            <div style={{ flex: "3 1 520px", minWidth: 0 }}>
              <ItemPhotos photos={item.photoUrls} title={item.title} />
            </div>

            <div style={{ flex: "2 1 340px", minWidth: 0, maxWidth: 500 }}>
              {item.brand && <p className="cc-brand" style={{ fontSize: 13 }}>{item.brand}</p>}
              <h1 className="cc-h1" style={{ fontSize: "clamp(34px, 4.4vw, 46px)", marginTop: 8 }}>{item.title}</h1>

              {sold ? (
                <p className="cc-success" style={{ marginTop: 20 }}>This piece has found a new home. New arrivals come in every week — <Link href="/shop">see what&apos;s new</Link>.</p>
              ) : (
                <p style={{ margin: "18px 0 0", display: "flex", gap: 14, alignItems: "baseline", flexWrap: "wrap" }}>
                  <span style={{ fontSize: 30, fontWeight: 600, color: "var(--cc-rose)" }}>{formatCurrency(item.price)}</span>
                  {off && item.retailPrice && <span className="cc-was" style={{ fontSize: 18 }}>Retail {formatCurrency(item.retailPrice)}</span>}
                  {off && <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.1em", background: "var(--cc-blush)", color: "var(--cc-berry)", padding: "5px 9px", border: "1px solid var(--cc-gold)" }}>You save {off}%</span>}
                </p>
              )}

              <dl className="cc-dl" style={{ marginTop: 22 }}>
                {item.size && <><dt>Size</dt><dd>{item.size}</dd></>}
                {item.condition && <><dt>Condition</dt><dd>{item.condition}</dd></>}
                {item.color && <><dt>Color</dt><dd>{item.color}</dd></>}
                {cat && <><dt>Category</dt><dd>{dept ? `${dept.name} · ` : ""}{shortCategoryName(cat.name)}</dd></>}
              </dl>

              {item.description && (
                <div style={{ marginTop: 24, paddingTop: 18, borderTop: "1px solid var(--cc-line-2)" }}>
                  <p className="cc-eyebrow" style={{ color: "var(--cc-plum)", fontWeight: 600 }}>Description</p>
                  <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: "var(--cc-body)", whiteSpace: "pre-line" }}>{item.description}</p>
                </div>
              )}

              {!sold && (
                <div id="hold" className="cc-box" style={{ marginTop: 28 }}>
                  <h2 className="cc-h3">Love it? We&apos;ll hold it for you</h2>
                  <p style={{ margin: "8px 0 18px", fontSize: 15, lineHeight: 1.6, color: "var(--cc-body)" }}>
                    Ask a question or request a hold, and we&apos;ll get back to you to arrange pickup{item.price >= 100 ? " or our 45-day layaway" : ""}.
                    Online checkout is coming soon.
                  </p>
                  <RequestForm kind="HOLD" itemId={item.id} itemTitle={item.title} today={todayIn(store.timezone)} />
                  <CallLine phone={store.phone} lead="Or call the boutique at" style={{ marginTop: 14 }} />
                </div>
              )}

              <div style={{ marginTop: 24, borderTop: "1px solid var(--cc-line-2)" }}>
                {item.price >= 100 && (
                  <div style={{ padding: "16px 0", borderBottom: "1px solid var(--cc-line-2)" }}>
                    <p className="cc-eyebrow" style={{ color: "var(--cc-plum)", fontWeight: 600 }}>45-day layaway</p>
                    <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: "var(--cc-body)" }}>This piece qualifies: a deposit today, then payments at day 15, 30 and 45.</p>
                  </div>
                )}
                <div style={{ padding: "16px 0", borderBottom: "1px solid var(--cc-line-2)" }}>
                  <p className="cc-eyebrow" style={{ color: "var(--cc-plum)", fontWeight: 600 }}>Pickup, shipping &amp; policy</p>
                  <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: "var(--cc-body)" }}>
                    Pick up at {store.address || "the boutique"}, or ask about shipping — free on orders over $100. All online sales are final. <Link href="/policies">Policies</Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {more.length > 0 && (
        <section className="cc-wrap" style={{ paddingBottom: 96 }} aria-labelledby="cc-more">
          <h2 id="cc-more" className="cc-h2" style={{ marginBottom: 24 }}>More new arrivals</h2>
          <div className="cc-grid">{more.map((it) => <ProductCard key={it.id} item={it} />)}</div>
        </section>
      )}
    </>
  );
}
