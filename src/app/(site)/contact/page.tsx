import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { directionsUrl, mapEmbedUrl, STORE_ADDRESS_FALLBACK } from "@/lib/site-contact";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { PageHero, HoursList } from "@/components/site/blocks";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contact & directions",
  description: "Call, email or visit Classic Consigns by KYS at 7214 Harford Road, Baltimore — hours, directions and parking.",
};

export default async function ContactPage() {
  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const content = await getSiteContent(store.id);
  const tel = (store.phone || "").replace(/[^\d+]/g, "");
  const address = store.address || STORE_ADDRESS_FALLBACK;

  return (
    <>
      <section className="cc-section" style={{ paddingBottom: 40 }}>
        <Sparkles count={10} seed={5} />
        <PageHero script="Come see us" title="Contact & directions">
          <Flourish />
          <p className="cc-lead" style={{ margin: "20px auto 0", maxWidth: 640 }}>
            Questions about an item, a consignment drop-off or an appointment? Call, email or stop by the boutique.
          </p>
        </PageHero>
      </section>

      <section className="cc-wrap" style={{ paddingBottom: 88 }}>
        <div className="cc-contact">
          <div className="cc-box cc-contact-info">
            <h2 className="cc-h3">The boutique</h2>
            <address style={{ fontStyle: "normal", margin: "12px 0 0", fontSize: 17, lineHeight: 1.7 }}>
              {store.name}<br />
              {address.split(",").map((part, i) => <span key={i} style={{ display: "block" }}>{part.trim()}</span>)}
            </address>
            <div className="cc-contact-actions">
              {tel && <a href={`tel:${tel}`} className="cc-btn cc-btn-primary">Call {store.phone}</a>}
              <a href={directionsUrl(store)} target="_blank" rel="noopener noreferrer" className="cc-btn cc-btn-outline">Get directions</a>
              {store.email && <a href={`mailto:${store.email}`} className="cc-btn cc-btn-outline">Email us</a>}
            </div>
            {store.email && <p className="cc-muted" style={{ margin: "10px 0 0", fontSize: 15 }}>Email: <a href={`mailto:${store.email}`}>{store.email}</a></p>}

            <h2 className="cc-h3" style={{ marginTop: 30 }}>Hours</h2>
            <div style={{ marginTop: 10, fontSize: 16 }}><HoursList hours={content.hours} /></div>

            {content.parking && (
              <>
                <h2 className="cc-h3" style={{ marginTop: 30 }}>Parking &amp; getting here</h2>
                <p style={{ margin: "10px 0 0", fontSize: 16, lineHeight: 1.6, color: "var(--cc-body)" }}>{content.parking}</p>
              </>
            )}

            <h2 className="cc-h3" style={{ marginTop: 30 }}>Plan your visit</h2>
            <ul className="cc-side-list" style={{ marginTop: 8 }}>
              <li><Link href="/services#book">Book a styling or private appointment →</Link></li>
              <li><Link href="/book">Book a consignment drop-off →</Link></li>
              <li><Link href="/shop">Ask about an item you saw online →</Link></li>
            </ul>
          </div>
          <div className="cc-contact-map">
            <iframe title={`Map showing ${store.name}`} src={mapEmbedUrl(store)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
        </div>
      </section>
    </>
  );
}
