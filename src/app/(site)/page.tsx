import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { newArrivals } from "@/lib/site-shop";
import { getGoogleReviews } from "@/lib/google-reviews";
import { upcomingEvents } from "@/lib/site-content";
import { todayIn } from "@/lib/day-range";
import { SITE_SERVICES, serviceHref } from "@/lib/site-services";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { ProductCard, PhotoOrPlaceholder } from "@/components/site/cards";
import { MusicButton, SignupForm } from "@/components/site/interactive";
import { EventList, HoursList, cycleKeyframes } from "@/components/site/blocks";
import { LOGO } from "@/components/site/logo";
import { localBusinessJsonLd, jsonLd } from "@/lib/site-seo";
import { getBaseUrl } from "@/lib/base-url";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ site?: string }> }) {
  // Signed-in staff land on their dashboard; "?site=1" previews the website.
  const { site } = await searchParams;
  if (site !== "1") {
    const session = await auth();
    if (session?.user) redirect("/home");
  }

  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const content = await getSiteContent(store.id);
  const [arrivals, gallery] = await Promise.all([
    newArrivals(store.id, 8),
    db.galleryPost.findMany({ where: { storeId: store.id, status: "PUBLISHED" }, orderBy: [{ eventDate: "desc" }, { createdAt: "desc" }], take: 3 }),
  ]);
  const events = upcomingEvents(content.events, todayIn(store.timezone)).slice(0, 3);
  // Live Google rating when set up; otherwise the numbers typed on the Website page.
  const live = await getGoogleReviews({ placeId: content.googlePlaceId, query: `${store.name}, ${store.address || "Baltimore, MD"}` });
  const rating = live?.rating != null ? live.rating.toFixed(1) : content.google.rating;
  const reviewCount = live?.count != null ? String(live.count) : content.google.reviewCount;

  const quotes = content.quotes;
  const QUOTE_SECONDS = 7;
  const slides = content.heroPhotos;
  const SLIDE_SECONDS = 7;

  return (
    <>
      {/* Hero: who we are on the left, the photo(s) on the right — text never sits on the photo */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(localBusinessJsonLd(store, content, getBaseUrl())) }} />
      <section className="cc-hero" aria-labelledby="cc-hero-title">
        <style>{cycleKeyframes("cc-quote-cycle", quotes.length) + cycleKeyframes("cc-slide-cycle", slides.length)}</style>
        <div className="cc-hero-grid">
          <div className="cc-hero-text">
            <div className="cc-above">
              <p className="cc-eyebrow" style={{ color: "var(--cc-gold-pale)" }}>Women&apos;s &amp; men&apos;s consignment boutique · Baltimore</p>
              <h1 id="cc-hero-title" className="cc-hero-title">Classic style, consciously consigned.</h1>
              <p className="cc-hero-lead">
                Quality, gently used — and sometimes brand-new — fashion for women and men. Designer names at prices you can smile about, on Harford Road.
              </p>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
                <Link href="/shop" className="cc-btn cc-btn-primary">Shop new arrivals</Link>
                <Link href="/consign" className="cc-btn cc-btn-gold">Consign with us</Link>
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 26 }}>
                {rating && (
                  <a className="cc-rating" href="/testimonials">
                    <span className="cc-stars" aria-hidden="true">★★★★★</span>
                    <span>{rating} on Google{reviewCount ? ` · ${reviewCount} reviews` : ""}</span>
                  </a>
                )}
                {content.musicUrl && <MusicButton src={content.musicUrl} />}
              </div>
              {quotes.length > 0 && (
                <div className="cc-quotes" aria-hidden="true">
                  {quotes.map((q, i) => (
                    <figure key={i} className="cc-quote" style={quotes.length > 1 ? { animation: `cc-quote-cycle ${quotes.length * QUOTE_SECONDS}s ease-in-out infinite`, animationDelay: `${i * QUOTE_SECONDS}s` } : { opacity: 1 }}>
                      <blockquote style={{ margin: 0 }}><p className="cc-quote-text">“{q.text}”</p></blockquote>
                      {q.by && <figcaption className="cc-quote-by">— {q.by}</figcaption>}
                    </figure>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="cc-hero-photo">
            <Sparkles tone="dark" hero count={8} big={26} />
            {slides.length ? (
              slides.map((src, i) => (
                <div key={src + i} className="cc-slide" style={slides.length > 1 ? { animation: `cc-slide-cycle ${slides.length * SLIDE_SECONDS}s infinite`, animationDelay: `${i * SLIDE_SECONDS}s` } : undefined}>
                  <img src={src} alt={i === 0 ? "Classic Consigns by KYS boutique" : ""} />
                </div>
              ))
            ) : (
              <div className="cc-ph cc-ph-dark"><img src={LOGO} alt="" /></div>
            )}
          </div>
        </div>
      </section>

      {/* Intro */}
      <section className="cc-section">
        <Sparkles count={10} seed={2} />
        <div className="cc-narrow cc-center cc-above">
          <h2 className="cc-h2" style={{ fontSize: "clamp(32px, 4.6vw, 44px)" }}>Sustainable style for more than 50 years</h2>
          <Flourish />
          <p className="cc-lead" style={{ margin: "22px auto 0", maxWidth: 760 }}>
            It&apos;s been Kimberly&apos;s way of life for half a century. Every piece is hand-picked and priced to sell — and new
            arrivals land every week. <Link href="/about" style={{ fontWeight: 600 }}>Meet Kimberly</Link>
          </p>
        </div>
      </section>

      {/* New arrivals */}
      <section className="cc-wrap" style={{ paddingBottom: 96 }} aria-labelledby="cc-arrivals">
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
          <div>
            <p className="cc-eyebrow">Just in</p>
            <h2 id="cc-arrivals" className="cc-h2">New arrivals</h2>
          </div>
          <Link href="/shop" className="cc-link-caps">View all</Link>
        </div>
        {arrivals.length ? (
          <div className="cc-grid">{arrivals.map((it) => <ProductCard key={it.id} item={it} />)}</div>
        ) : (
          <p className="cc-box cc-lead" style={{ margin: 0 }}>Fresh pieces are on their way online. In the meantime, come see everything in store — new arrivals every week.</p>
        )}
      </section>

      {/* Shop by department */}
      <section className="cc-section cc-blush" aria-labelledby="cc-shop-tiles">
        <Sparkles count={12} seed={3} />
        <div className="cc-wrap cc-above">
          <h2 id="cc-shop-tiles" className="cc-h2 cc-center" style={{ marginBottom: 32 }}>Shop the boutique</h2>
          <div className="cc-tiles">
            {[
              ["Women", "/shop?dept=women", content.categoryPhotos.women, "Suits · Dresses · Tops · Sweaters · Skirts · Pants · Evening · Coats", content.categoryFit.women],
              ["Men", "/shop?dept=men", content.categoryPhotos.men, "Suits · Shirts · Pants · Sweaters · Coats & Jackets", content.categoryFit.men],
              ["Shoes, Boots & Accessories", "/shop?collection=accessories", content.categoryPhotos.accessories, "Handbags · Belts · Scarves · Jewelry · Fine jewelry", content.categoryFit.accessories],
            ].map(([name, href, photo, sub, fit]) => (
              <Link key={href as string} href={href as string} className={`cc-tile${fit && photo ? " cc-tile-whole" : ""}`}>
                {fit && photo ? (
                  <>
                    {/* The whole photo, with a soft blurred copy filling any space around it. */}
                    <span className="cc-tile-blur" aria-hidden="true" style={{ backgroundImage: `url("${photo}")` }} />
                    <img src={photo as string} alt="" />
                  </>
                ) : (
                  <PhotoOrPlaceholder src={photo as string} dark />
                )}
                <span className="cc-tile-text">
                  <span className="cc-tile-name">{name}</span>
                  <span className="cc-tile-sub">{sub}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="cc-section" aria-labelledby="cc-services">
        <Sparkles count={8} seed={4} />
        <div className="cc-wrap cc-above">
          <div className="cc-center" style={{ marginBottom: 40 }}>
            <p className="cc-eyebrow">More than a boutique</p>
            <h2 id="cc-services" className="cc-h2">Services</h2>
          </div>
          <div className="cc-services">
            {SITE_SERVICES.map((s) => (
              <Link key={s.slug} href={serviceHref(s)} className="cc-service">
                <span className="cc-service-name">{s.name}</span>
                <span className="cc-service-blurb">{s.blurb}</span>
                <span className="cc-service-cta">{s.cta} →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Events & hours */}
      <section className="cc-section cc-dark" aria-labelledby="cc-events">
        <Sparkles tone="dark" count={10} seed={5} />
        <div className="cc-wrap cc-above" style={{ display: "flex", gap: 56, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: "1 1 380px" }}>
            <p className="cc-eyebrow">Events &amp; hours</p>
            <h2 id="cc-events" className="cc-h2 cc-gold">Pop-ups, fashion shows &amp; Sip and Shop nights</h2>
            <p className="cc-lead" style={{ marginTop: 18 }}>Find us at festivals, fashion shows and pop-up shops around Baltimore — or book a private appointment at the boutique.</p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 26 }}>
              <Link href="/services#book" className="cc-btn cc-btn-primary">Book an appointment</Link>
              <Link href="/events" className="cc-btn cc-btn-gold">All events</Link>
            </div>
          </div>
          <div style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", gap: 1 }}>
            <EventList events={events} empty="New events are announced here — join our list below to hear first." />
            <div className="cc-event" style={{ display: "block" }}>
              <p className="cc-eyebrow" style={{ marginBottom: 10 }}>Boutique hours</p>
              <HoursList hours={content.hours} />
            </div>
          </div>
        </div>
      </section>

      {/* Gallery teaser */}
      {gallery.length > 0 && (
        <section className="cc-section" aria-labelledby="cc-gallery">
          <Sparkles count={8} seed={7} />
          <div className="cc-wrap cc-above">
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
              <div>
                <p className="cc-eyebrow">Styled by Classic Consigns</p>
                <h2 id="cc-gallery" className="cc-h2">Gallery</h2>
              </div>
              <Link href="/gallery" className="cc-link-caps">See the gallery</Link>
            </div>
            <div className="cc-boxes" style={{ alignItems: "start" }}>
              {gallery.map((g) => (
                <Link key={g.id} href="/gallery" className="cc-box" style={{ padding: 0, textDecoration: "none", color: "inherit" }}>
                  <div style={{ ...(g.mediaType === "VIDEO" ? { aspectRatio: "1" } : {}), position: "relative", overflow: "hidden", background: "var(--cc-blush)" }}>
                    {g.mediaType === "VIDEO" ? (
                      <video src={`${g.mediaUrl}#t=0.5`} muted playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <img src={g.mediaUrl} alt="" loading="lazy" style={{ width: "100%", height: "auto", display: "block" }} />
                    )}
                  </div>
                  <div style={{ padding: "16px 20px 20px" }}>
                    <p style={{ margin: 0, fontSize: 17, fontWeight: 500 }}>{g.title}</p>
                    {g.eventDate && <p className="cc-muted" style={{ margin: "6px 0 0", fontSize: 13, letterSpacing: "0.1em", textTransform: "uppercase" }}>{g.eventDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Email sign-up */}
      <section className="cc-section cc-pinkband" aria-labelledby="cc-signup">
        <Sparkles count={12} seed={8} />
        <div className="cc-narrow cc-center cc-above">
          <p className="cc-script" style={{ margin: 0, fontSize: 46, color: "var(--cc-berry)" }}>Be the first to know</p>
          <h2 id="cc-signup" className="cc-h2" style={{ fontSize: "clamp(26px, 3.4vw, 34px)", marginTop: 6 }}>New arrivals, sales &amp; private events — in your inbox</h2>
          <div style={{ marginTop: 26 }}><SignupForm /></div>
          <p style={{ margin: "14px 0 0", fontSize: 13, color: "var(--cc-body)" }}>Unsubscribe anytime. See our <Link href="/policies#privacy">privacy policy</Link>.</p>
        </div>
      </section>
    </>
  );
}
