import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { getGoogleReviews } from "@/lib/google-reviews";
import { googleReviewsLink } from "@/lib/site-contact";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { PageHero } from "@/components/site/blocks";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Testimonials",
  description: "What clients say about Classic Consigns by KYS — reviews from Google and our customers.",
};

const Stars = ({ n }: { n: number }) => (
  <span className="cc-stars" aria-label={`${n} out of 5 stars`} style={{ color: "#C9A24B" }}>{"★★★★★".slice(0, Math.round(n))}<span style={{ opacity: 0.25 }}>{"★★★★★".slice(Math.round(n))}</span></span>
);

export default async function TestimonialsPage() {
  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const content = await getSiteContent(store.id);
  const google = await getGoogleReviews({ placeId: content.googlePlaceId, query: `${store.name}, ${store.address || "Baltimore, MD"}` });

  const rating = google?.rating ?? (Number(content.google.rating) || null);
  const count = google?.count ?? (Number(content.google.reviewCount) || null);
  const reviewsUrl = googleReviewsLink(store, content.google.url, google?.url);
  const yelpRating = Number(content.yelp.rating) || null;
  const yelpCount = Number(content.yelp.reviewCount) || null;

  return (
    <>
      <section className="cc-section" style={{ paddingBottom: 40 }}>
        <Sparkles count={12} seed={4} />
        <PageHero script="Kind words" title="Testimonials">
          <Flourish />
          {(rating || yelpRating) && (
            <div style={{ marginTop: 24, display: "flex", gap: 18, justifyContent: "center", flexWrap: "wrap" }}>
              {rating && (
                <div className="cc-box" style={{ minWidth: 250, textAlign: "center", padding: "22px 26px" }}>
                  <p className="cc-eyebrow" style={{ color: "var(--cc-plum)", fontWeight: 600 }}>Google</p>
                  <p style={{ margin: 0, fontSize: 26 }}><Stars n={rating} /></p>
                  <p style={{ margin: "6px 0 0", fontSize: 16, color: "var(--cc-body)" }}><strong style={{ color: "var(--cc-plum)" }}>{rating.toFixed(1)}</strong>{count ? ` · ${count} reviews` : ""}</p>
                  {reviewsUrl && <a href={reviewsUrl} target="_blank" rel="noopener noreferrer" className="cc-btn cc-btn-outline" style={{ marginTop: 14, minHeight: 44 }}>Read on Google</a>}
                </div>
              )}
              {yelpRating && (
                <div className="cc-box" style={{ minWidth: 250, textAlign: "center", padding: "22px 26px" }}>
                  <p className="cc-eyebrow" style={{ color: "#B5302A", fontWeight: 600 }}>Yelp</p>
                  <p style={{ margin: 0, fontSize: 26 }}><Stars n={yelpRating} /></p>
                  <p style={{ margin: "6px 0 0", fontSize: 16, color: "var(--cc-body)" }}><strong style={{ color: "var(--cc-plum)" }}>{yelpRating.toFixed(1)}</strong>{yelpCount ? ` · ${yelpCount} reviews` : ""}</p>
                  {content.yelp.url && <a href={content.yelp.url} target="_blank" rel="noopener noreferrer" className="cc-btn cc-btn-outline" style={{ marginTop: 14, minHeight: 44 }}>Read on Yelp</a>}
                </div>
              )}
            </div>
          )}
        </PageHero>
      </section>

      {google && google.reviews.length > 0 && (
        <section className="cc-wrap" style={{ paddingBottom: 64 }} aria-labelledby="cc-google">
          <h2 id="cc-google" className="cc-h2 cc-center" style={{ marginBottom: 28 }}>From Google</h2>
          <div className="cc-boxes">
            {google.reviews.map((r, i) => (
              <figure key={i} className="cc-box cc-quote-card">
                <Stars n={r.rating} />
                <blockquote>“{r.text}”</blockquote>
                <figcaption className="cc-quote-meta">
                  {r.authorPhoto && <img src={r.authorPhoto} alt="" referrerPolicy="no-referrer" />}
                  <span>
                    {r.authorUrl ? <a href={r.authorUrl} target="_blank" rel="noopener noreferrer">{r.author}</a> : r.author}
                    {r.when ? ` · ${r.when}` : ""}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="cc-muted cc-center" style={{ fontSize: 13, marginTop: 18 }}>Reviews from Google, updated automatically.</p>
        </section>
      )}

      {content.testimonials.length > 0 && (
        <section className="cc-section cc-blush" aria-labelledby="cc-clients">
          <Sparkles count={10} seed={6} />
          <div className="cc-wrap cc-above">
            <h2 id="cc-clients" className="cc-h2 cc-center" style={{ marginBottom: 28 }}>From our clients</h2>
            <div className="cc-boxes">
              {content.testimonials.map((t, i) => (
                <figure key={i} className="cc-box cc-quote-card">
                  {t.rating > 0 && <Stars n={t.rating} />}
                  <blockquote>“{t.text}”</blockquote>
                  <figcaption className="cc-quote-meta">
                    <span>
                      {t.name || "A happy client"}
                      {t.source ? ` · ${t.source}` : ""}
                      {t.date ? ` · ${new Date(`${t.date}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}` : ""}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {!google?.reviews.length && content.testimonials.length === 0 && (
        <section className="cc-narrow" style={{ paddingBottom: 72 }}>
          <p className="cc-box cc-lead" style={{ margin: 0, textAlign: "center" }}>
            Client stories are coming soon. {reviewsUrl ? <>Meanwhile, <a href={reviewsUrl} target="_blank" rel="noopener noreferrer">read our reviews on Google</a>.</> : null}
          </p>
        </section>
      )}

      <section className="cc-narrow cc-center" style={{ paddingBottom: 96 }}>
        <p className="cc-lead" style={{ margin: 0 }}>Shopped or consigned with us? We&apos;d love to hear about it.</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 18 }}>
          {reviewsUrl && <a href={reviewsUrl} target="_blank" rel="noopener noreferrer" className="cc-btn cc-btn-primary">Leave a Google review</a>}
          <Link href="/gallery" className="cc-btn cc-btn-outline">See client looks</Link>
        </div>
      </section>
    </>
  );
}
