import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { PageHero } from "@/components/site/blocks";
import { CallLine } from "@/components/site/call-line";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Consign with us",
  description: "Turn your closet into cash. Book a Saturday drop-off at Classic Consigns by KYS, see what we accept and track your sales online.",
};

const STEPS: [string, string][] = [
  ["Book a drop-off", "Pick a Saturday slot online (12–3 pm). On your first visit, bring up to 10 items — shoes and jewelry don't count toward the limit."],
  ["We price & display", "We review each piece, price it to sell, tag it and put it on the floor — and online."],
  ["Track your sales", "Follow your items, sales and balance anytime in your consignor portal."],
  ["Get paid", "When your pieces sell, you earn your share. Request a payout whenever you like."],
];

export default async function ConsignPage() {
  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const content = await getSiteContent(store.id);

  return (
    <>
      <section className="cc-section" style={{ paddingBottom: 56 }}>
        <Sparkles count={12} seed={3} />
        <PageHero script="Consign with us" title="Turn your closet into cash — sustainably">
          <Flourish />
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 28 }}>
            <Link href="/book" className="cc-btn cc-btn-primary">Book a drop-off</Link>
            {content.agreementUrl && (
              <a href={content.agreementUrl} className="cc-btn cc-btn-outline" target="_blank" rel="noopener noreferrer" download>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11" /><path d="M7 10l5 5 5-5" /><path d="M5 20h14" /></svg>
                Download the agreement (PDF)
              </a>
            )}
            <Link href="/portal/login" className="cc-btn cc-btn-outline">Consignor login</Link>
          </div>
          <CallLine phone={store.phone} lead="Questions about consigning? Call us at" style={{ marginTop: 18 }} />
        </PageHero>
      </section>

      {content.consignTerms.length > 0 && (
        <section className="cc-wrap" style={{ paddingBottom: 64 }} aria-labelledby="cc-terms">
          <h2 id="cc-terms" className="cc-h2 cc-center" style={{ marginBottom: 28 }}>Terms at a glance</h2>
          <dl className="cc-terms">
            {content.consignTerms.map((t, i) => (
              <div key={i} className="cc-box">
                <dt className="cc-h3" style={{ fontSize: 24 }}>{t.label}</dt>
                <dd style={{ margin: "8px 0 0", fontSize: 16, lineHeight: 1.6, color: "var(--cc-body)" }}>{t.text}</dd>
              </div>
            ))}
          </dl>
          {content.agreementUrl && (
            <p className="cc-center cc-muted" style={{ margin: "18px 0 0", fontSize: 15 }}>
              The full details are in our <a href={content.agreementUrl} target="_blank" rel="noopener noreferrer">consignment agreement (PDF)</a>.
            </p>
          )}
        </section>
      )}

      <section className="cc-wrap" style={{ paddingBottom: 72 }} aria-labelledby="cc-how">
        <h2 id="cc-how" className="cc-h2 cc-center" style={{ marginBottom: 28 }}>How it works</h2>
        <ol className="cc-boxes" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {STEPS.map(([title, text], i) => (
            <li key={title} className="cc-box">
              <p className="cc-serif cc-gold" style={{ margin: 0, fontSize: 44, fontWeight: 600, lineHeight: 1 }}>{i + 1}</p>
              <p className="cc-h3" style={{ margin: "8px 0 0" }}>{title}</p>
              <p style={{ margin: "10px 0 0", fontSize: 15, lineHeight: 1.6, color: "var(--cc-body)" }}>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="cc-section cc-blush" aria-label="What we accept">
        <Sparkles count={10} seed={4} />
        <div className="cc-wrap cc-above cc-boxes">
          <div className="cc-box">
            <h2 className="cc-h3" style={{ fontSize: 30 }}>What we take</h2>
            <ul style={{ margin: "14px 0 0", paddingLeft: 20, fontSize: 16, lineHeight: 1.9, color: "#3f2b43" }}>
              {content.consignTake.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </div>
          <div className="cc-box">
            <h2 className="cc-h3" style={{ fontSize: 30 }}>What we don&apos;t take</h2>
            <ul style={{ margin: "14px 0 0", paddingLeft: 20, fontSize: 16, lineHeight: 1.9, color: "#3f2b43" }}>
              {content.consignDontTake.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
