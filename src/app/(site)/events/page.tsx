import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { upcomingEvents } from "@/lib/site-content";
import { todayIn } from "@/lib/day-range";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { EventList, HoursList, PageHero } from "@/components/site/blocks";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Events & hours", description: "Pop-ups, fashion shows, Sip & Shop nights and boutique hours for Classic Consigns by KYS." };

export default async function EventsPage() {
  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const content = await getSiteContent(store.id);
  const events = upcomingEvents(content.events, todayIn(store.timezone));

  return (
    <>
      <section className="cc-section" style={{ paddingBottom: 48 }}>
        <Sparkles count={12} seed={5} />
        <PageHero script="Come see us" title="Events & hours">
          <Flourish />
        </PageHero>
      </section>
      <section className="cc-section cc-dark">
        <Sparkles tone="dark" count={12} seed={6} />
        <div className="cc-wrap cc-above" style={{ display: "flex", gap: 48, flexWrap: "wrap", alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 460px", display: "flex", flexDirection: "column", gap: 1 }}>
            <h2 className="cc-h2 cc-gold" style={{ marginBottom: 20 }}>Upcoming events</h2>
            <EventList events={events} empty="No events scheduled right now — join our email list on the home page to hear about the next one first." />
          </div>
          <div style={{ flex: "1 1 320px" }}>
            <h2 className="cc-h2 cc-gold" style={{ marginBottom: 20 }}>Boutique hours</h2>
            <div className="cc-event" style={{ display: "block" }}><HoursList hours={content.hours} /></div>
            <p className="cc-lead" style={{ marginTop: 20 }}>{store.address}</p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
              <Link href="/services#book" className="cc-btn cc-btn-primary">Book an appointment</Link>
              <Link href="/services?service=sip-and-shop#book" className="cc-btn cc-btn-gold">Host a Sip &amp; Shop</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
