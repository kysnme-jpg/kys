import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { PhotoOrPlaceholder } from "@/components/site/cards";
import { HoursList } from "@/components/site/blocks";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "About Kimberly",
  description: "Kimberly Y. Stokes, owner of Classic Consigns by KYS — sustainable fashion has been her way of life for more than 50 years.",
};

const JOURNEY: [string, string, string][] = [
  ["The beginning", "A Parkville basement", "A longtime Parkville resident and homeowner, Kimberly launched the boutique from the basement of her home."],
  ["In her mother's honor", "“Pursue it.”", "Her mother encouraged her to pursue the business before passing away in 2015 — making every milestone especially meaningful."],
  ["December 2023", "7214 Harford Road", "Classic Consigns by KYS moved into its current home in Baltimore, serving a larger community."],
  ["Today", "The next stage", "Reaching more people who want quality, stylish fashion at affordable prices — with a positive impact on the environment."],
];

export default async function AboutPage() {
  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const content = await getSiteContent(store.id);
  const tel = (store.phone || "").replace(/[^\d+]/g, "");

  return (
    <>
      <section className="cc-section">
        <Sparkles count={10} seed={2} />
        <div className="cc-wrap cc-above" style={{ display: "flex", gap: 64, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: "1 1 360px", maxWidth: 520, aspectRatio: "4 / 5", position: "relative", overflow: "hidden", background: "var(--cc-blush)", border: "2px solid var(--cc-gold)" }}>
            {content.aboutPhoto ? (
              <img src={content.aboutPhoto} alt="Kimberly Y. Stokes at Classic Consigns by KYS" style={{ width: "100%", height: "100%", objectFit: "cover", transform: content.aboutPhotoFlip ? "scaleX(-1)" : undefined }} />
            ) : (
              <PhotoOrPlaceholder />
            )}
          </div>
          <div style={{ flex: "1 1 420px" }}>
            <p className="cc-eyebrow">Owner · Sustainable fashion advocate</p>
            <h1 className="cc-h1">Kimberly Y. Stokes</h1>
            <p className="cc-serif" style={{ margin: "18px 0 0", fontStyle: "italic", fontWeight: 500, fontSize: "clamp(24px, 3vw, 30px)", lineHeight: 1.3, color: "var(--cc-berry)" }}>
              Sustainable fashion isn&apos;t a trend — it has been a way of life for more than 50 years.
            </p>
            <p className="cc-lead" style={{ marginTop: 22 }}>
              A Baltimore-area entrepreneur, nonprofit executive, fashion enthusiast and longtime advocate for sustainable fashion, Kimberly
              owns Classic Consigns by KYS — a full-service consignment boutique specializing in affordable, quality, stylish and, most
              importantly, sustainable fashion for women and men.
            </p>
          </div>
        </div>
      </section>

      <section className="cc-surface" style={{ borderTop: "1px solid var(--cc-line)", borderBottom: "1px solid var(--cc-line)", position: "relative", overflow: "hidden" }}>
        <Sparkles count={8} seed={3} />
        <div className="cc-narrow cc-prose cc-above" style={{ paddingTop: 80, paddingBottom: 72 }}>
          <h2 style={{ marginTop: 0 }}>Where it began</h2>
          <p>Education was extremely important to Kimberly&apos;s parents. Because attending private schools was costly, her family shopped at thrift and consignment stores — yet they always remained fashionable. Those early experiences taught Kimberly that looking stylish did not have to mean spending a fortune, and planted the seed for what would eventually become Classic Consigns by KYS.</p>
          <p>Kimberly has always had a special ability to find treasures. Thrift stores, consignment boutiques, estate sales and other unique shopping destinations have long been part of her lifestyle. Wherever she travels, she makes it a point to seek out thrift and consignment stores, searching for distinctive pieces for herself, her clients and the boutique. Today, approximately 75% of the boutique&apos;s merchandise is consigned, while the rest includes unique treasures Kimberly discovers during her travels.</p>
          <p>Over the years, Kimberly has introduced family members, friends, coworkers, models, new clients and others to sustainable fashion. She believes sustainability is one way each of us can do our part to help the environment while also enjoying the tremendous savings that come from purchasing quality pre-owned fashion.</p>
          <p style={{ marginBottom: 0 }}>Her love of fashion goes beyond shopping: she has styled individuals and participated in, coordinated and produced fashion shows. Through Classic Consigns by KYS, she continues to show how secondhand fashion can be sophisticated, fashionable, affordable and environmentally responsible.</p>
        </div>
      </section>

      <section className="cc-section">
        <Sparkles count={8} seed={4} />
        <div className="cc-wrap cc-above">
          <h2 className="cc-h2 cc-center">The journey</h2>
          <Flourish />
          <ol style={{ listStyle: "none", margin: "36px 0 0", padding: 0 }} className="cc-boxes">
            {JOURNEY.map(([when, title, text]) => (
              <li key={title} className="cc-box">
                <p className="cc-eyebrow">{when}</p>
                <p className="cc-h3" style={{ margin: "6px 0 0" }}>{title}</p>
                <p style={{ margin: "10px 0 0", fontSize: 15, lineHeight: 1.6, color: "var(--cc-body)" }}>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="cc-section cc-dark">
        <Sparkles tone="dark" count={10} seed={5} />
        <div className="cc-wrap cc-above" style={{ display: "flex", gap: 56, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: "1 1 420px" }}>
            <p className="cc-eyebrow">Giving back</p>
            <h2 className="cc-h2 cc-gold">Complimentary makeovers for those in need</h2>
            <p className="cc-lead" style={{ marginTop: 18 }}>
              Each year, Classic Consigns offers select complimentary makeovers to individuals in need — particularly those who need
              professional or office attire for an interview, a new job or another important opportunity. Kimberly believes clothing can help
              someone walk into a room with greater confidence, and that giving back should remain an important part of the boutique&apos;s growth.
            </p>
          </div>
          <div style={{ flex: "1 1 340px", aspectRatio: "4 / 3", position: "relative", overflow: "hidden", border: "1px solid var(--cc-gold)" }}>
            <PhotoOrPlaceholder src={content.givingBackPhoto} dark />
          </div>
        </div>
      </section>

      <section className="cc-section">
        <Sparkles count={8} seed={6} />
        <div className="cc-wrap cc-above cc-boxes" style={{ gap: 40 }}>
          <div>
            <h2 className="cc-h3" style={{ fontSize: 30 }}>Leadership by day</h2>
            <p style={{ margin: "12px 0 0", fontSize: 16, lineHeight: 1.7, color: "var(--cc-body)" }}>
              Kimberly earned her Bachelor of Arts in Community Studies and Civic Engagement from the University of Baltimore. By day she serves as
              Director of Operations for a global nonprofit organization, bringing leadership, operations, community engagement and organizational
              management into her entrepreneurial endeavors.
            </p>
          </div>
          <div>
            <h2 className="cc-h3" style={{ fontSize: 30 }}>Out in the community</h2>
            <p style={{ margin: "12px 0 0", fontSize: 16, lineHeight: 1.7, color: "var(--cc-body)" }}>
              The boutique participates in festivals, fashion shows, pop-up shops, Sip &amp; Shop events and community collaborations —
              introducing even more people to sustainable fashion. <Link href="/events">See upcoming events</Link>.
            </p>
          </div>
          <div className="cc-box">
            <h2 className="cc-h3" style={{ fontSize: 30 }}>Visit &amp; contact</h2>
            <p style={{ margin: "12px 0 14px", fontSize: 16, lineHeight: 1.8 }}>
              {store.name}<br />{store.address || "7214 Harford Road, Baltimore, Maryland 21234"}<br />
              {store.phone && <a href={`tel:${tel}`}>{store.phone}</a>}
            </p>
            <HoursList hours={content.hours} />
            <Link href="/services#book" className="cc-btn cc-btn-primary" style={{ marginTop: 20 }}>Book an appointment</Link>
          </div>
        </div>
      </section>
    </>
  );
}
