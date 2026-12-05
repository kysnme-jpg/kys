import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { SPONSOR_KINDS } from "@/lib/site-content";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { PageHero } from "@/components/site/blocks";
import { SocialPosts } from "@/components/site/social";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Sponsorship",
  description: "The sponsors, marketing partners and community partners of Classic Consigns by KYS — and how to partner with us.",
};

const HEADINGS: Record<string, string> = {
  Sponsor: "Our sponsors",
  "Marketing partner": "Marketing partners",
  "Community partner": "Community partners",
  Media: "In the media",
};

export default async function SponsorshipPage() {
  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const content = await getSiteContent(store.id);
  const groups = SPONSOR_KINDS.map((kind) => ({ kind, list: content.sponsors.filter((s) => s.kind === kind) })).filter((g) => g.list.length);

  return (
    <>
      <section className="cc-section" style={{ paddingBottom: 48 }}>
        <Sparkles count={12} seed={2} />
        <PageHero script="With gratitude" title="Sponsorship">
          <Flourish />
          <p className="cc-lead" style={{ margin: "18px auto 0", maxWidth: 700 }}>
            Our fashion shows, pop-ups, Sip &amp; Shop nights and community makeovers happen thanks to the businesses and
            organizations who stand with us.
          </p>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 24 }}>
            <Link href="/services?service=partner#book" className="cc-btn cc-btn-primary">Become a sponsor or partner</Link>
          </div>
        </PageHero>
      </section>

      {groups.length === 0 ? (
        <section className="cc-narrow" style={{ paddingBottom: 72 }}>
          <p className="cc-box cc-lead" style={{ margin: 0, textAlign: "center" }}>
            Our sponsor and partner showcase is coming soon. Interested in partnering with Classic Consigns? <Link href="/services?service=partner#book">Tell us about your business</Link>.
          </p>
        </section>
      ) : (
        groups.map((g, gi) => (
          <section key={g.kind} className={`cc-section${gi % 2 ? " cc-blush" : ""}`} style={{ paddingTop: gi ? undefined : 24 }}>
            <Sparkles count={8} seed={3 + gi} />
            <div className="cc-wrap cc-above">
              <h2 className="cc-h2 cc-center" style={{ marginBottom: 32 }}>{HEADINGS[g.kind] || g.kind}</h2>
              <div className="cc-boxes">
                {g.list.map((sp) => (
                  <article key={sp.name} className="cc-box cc-sponsor">
                    <div className="cc-sponsor-logo">
                      {sp.logo ? <img src={sp.logo} alt={`${sp.name} logo`} /> : <span className="cc-serif" style={{ fontSize: 26, fontWeight: 600, textAlign: "center" }}>{sp.name}</span>}
                    </div>
                    <h3 className="cc-h3" style={{ fontSize: 24 }}>{sp.name}</h3>
                    {sp.description && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: "var(--cc-body)", whiteSpace: "pre-line" }}>{sp.description}</p>}
                    {sp.url && <a href={sp.url} target="_blank" rel="noopener noreferrer" className="cc-link-caps" style={{ marginTop: "auto" }}>Visit {sp.name} →</a>}
                  </article>
                ))}
              </div>
            </div>
          </section>
        ))
      )}

      {content.socialPosts.length > 0 && (
        <section className="cc-section cc-pinkband" aria-labelledby="cc-social">
          <Sparkles count={10} seed={9} />
          <div className="cc-wrap cc-above">
            <div className="cc-center" style={{ marginBottom: 32 }}>
              <p className="cc-eyebrow">Follow along</p>
              <h2 id="cc-social" className="cc-h2">From our social media</h2>
            </div>
            <SocialPosts posts={content.socialPosts} />
          </div>
        </section>
      )}
    </>
  );
}
