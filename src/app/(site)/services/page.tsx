import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { todayIn } from "@/lib/day-range";
import { BOOKABLE_SERVICES, BOOKING_TIMES, SITE_SERVICES, serviceHref } from "@/lib/site-services";
import { RequestForm } from "@/components/site/interactive";
import { CallLine } from "@/components/site/call-line";
import { StylistCards } from "@/components/site/social";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { HoursList, PageHero } from "@/components/site/blocks";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Services",
  description: "Personal styling, wardrobe for shoots and shows, private Sip & Shop parties, ensemble rentals, layaway and vending — book online.",
};

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ service?: string; stylist?: string }> }) {
  const { service, stylist } = await searchParams;
  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const content = await getSiteContent(store.id);
  const initial = BOOKABLE_SERVICES.find((s) => s.slug === service)?.name ?? BOOKABLE_SERVICES[0].name;

  return (
    <>
      <section className="cc-section" style={{ paddingBottom: 48 }}>
        <Sparkles count={12} seed={1} />
        <PageHero script="Let us style you" title="Services">
          <Flourish />
          <p className="cc-lead" style={{ margin: "18px auto 0", maxWidth: 680 }}>Choose a service, pick a day, and you&apos;ll get a confirmation by email or text — and so will we.</p>
        </PageHero>
      </section>

      <section className="cc-wrap" style={{ paddingBottom: 72 }}>
        <div className="cc-services">
          {SITE_SERVICES.map((s) => (
            <Link key={s.slug} href={serviceHref(s)} className="cc-service" scroll={s.slug === "consign"}>
              <span className="cc-service-name">{s.name}</span>
              <span className="cc-service-blurb">{s.blurb}</span>
              <span className="cc-service-cta">{s.cta} →</span>
            </Link>
          ))}
        </div>
      </section>

      {content.stylists.length > 0 && (
        <section className="cc-section" style={{ paddingTop: 0 }} aria-labelledby="cc-stylists">
          <Sparkles count={8} seed={6} />
          <div className="cc-wrap cc-above">
            <div className="cc-center" style={{ marginBottom: 32 }}>
              <p className="cc-eyebrow">Personal shopping &amp; styling</p>
              <h2 id="cc-stylists" className="cc-h2">Meet our stylists</h2>
            </div>
            <StylistCards stylists={content.stylists} />
          </div>
        </section>
      )}

      <section id="book" className="cc-section cc-blush" style={{ scrollMarginTop: 20 }}>
        <Sparkles count={12} seed={2} />
        <div className="cc-wrap cc-above" style={{ display: "flex", gap: 48, flexWrap: "wrap", alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 340px" }}>
            <p className="cc-eyebrow">Book an appointment</p>
            <h2 className="cc-h2">Request a time that suits you</h2>
            <p className="cc-lead" style={{ marginTop: 14 }}>
              We&apos;ll confirm by email or text. Dropping off items to consign? Use our{" "}
              <Link href="/book">consignment drop-off booking</Link> (Saturdays, 12–3 pm).
            </p>
            <CallLine phone={store.phone} style={{ marginTop: 12 }} />
            <div className="cc-box" style={{ marginTop: 22 }}>
              <p className="cc-eyebrow" style={{ color: "var(--cc-plum)", fontWeight: 600 }}>Boutique hours</p>
              <HoursList hours={content.hours} />
            </div>
          </div>
          <div className="cc-box" style={{ flex: "1 1 440px" }}>
            <RequestForm key={`${initial}|${stylist || ""}`} kind="SERVICE" services={BOOKABLE_SERVICES.map((s) => s.name)} initialService={initial} today={todayIn(store.timezone)} times={BOOKING_TIMES}
              stylists={content.stylists} stylistService={SITE_SERVICES.find((s) => s.slug === "styling")!.name} initialStylist={stylist || ""} />
          </div>
        </div>
      </section>
    </>
  );
}
