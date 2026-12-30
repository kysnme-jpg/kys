import Link from "next/link";
import type { SiteContent } from "@/lib/site-content";
import type { SiteStore } from "@/lib/site";
import { Sparkles } from "@/components/site/sparkles";
import { directionsUrl, STORE_ADDRESS_FALLBACK } from "@/lib/site-contact";


export function SiteFooter({ store, content }: { store: SiteStore; content: SiteContent }) {
  const social = [
    ["Instagram", content.social.instagram],
    ["Facebook", content.social.facebook],
    ["TikTok", content.social.tiktok],
  ].filter(([, url]) => url);
  const tel = (store.phone || "").replace(/[^\d+]/g, "");
  return (
    <footer className="cc-footer">
      <Sparkles tone="dark" count={12} seed={6} />
      <div className="cc-wrap cc-above">
        <div className="cc-footer-grid">
          <div>
            <p className="cc-serif cc-gold" style={{ margin: 0, fontSize: 28, fontWeight: 600 }}>{store.name}</p>
            <p style={{ margin: "14px 0 0", fontSize: 15, lineHeight: 1.7 }}>
              {(store.address || STORE_ADDRESS_FALLBACK).split(",").map((part, i) => (
                <span key={i} style={{ display: "block" }}>{part.trim()}</span>
              ))}
            </p>
            <ul style={{ marginTop: 10 }}>
              {store.phone && <li><a href={`tel:${tel}`} style={{ color: "var(--cc-gold-light)" }}>Call {store.phone}</a></li>}
              {store.email && <li><a href={`mailto:${store.email}`} style={{ color: "var(--cc-gold-light)" }}>{store.email}</a></li>}
              <li><a href={directionsUrl(store)} target="_blank" rel="noopener noreferrer">Get directions ↗</a></li>
            </ul>
          </div>
          <div>
            <h2>Shop</h2>
            <ul>
              <li><Link href="/shop?dept=women">Women</Link></li>
              <li><Link href="/shop?dept=men">Men</Link></li>
              <li><Link href="/shop?collection=accessories">Shoes &amp; Accessories</Link></li>
              <li><Link href="/shop?collection=luxury">Luxury</Link></li>
              <li><Link href="/shop">New arrivals</Link></li>
            </ul>
          </div>
          <div>
            <h2>Hours</h2>
            <ul>
              {content.hours.map((h, i) => (
                <li key={i}>{h.days}: {h.hours}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Visit &amp; policies</h2>
            <ul>
              <li><Link href="/contact">Contact &amp; directions</Link></li>
              <li><Link href="/services">Book an appointment</Link></li>
              <li><Link href="/consign">Consign with us</Link></li>
              <li><Link href="/events">Events</Link></li>
              <li><Link href="/gallery">Gallery</Link></li>
              <li><Link href="/testimonials">Testimonials</Link></li>
              <li><Link href="/sponsorship">Sponsorship</Link></li>
              <li><Link href="/policies">Shipping, returns &amp; privacy</Link></li>
              <li><Link href="/portal/login">Consignor login</Link></li>
              {social.map(([label, url]) => (
                <li key={label}><a href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="cc-footer-bottom">
          <span>© {new Date().getFullYear()} {store.name}</span>
          <span>We accept Visa · Mastercard · Amex · Discover · PayPal · Cash App · Zelle</span>
          <Link href="/login" style={{ color: "#d7c2d8" }}>Staff login</Link>
        </div>
      </div>
    </footer>
  );
}

export { SiteHeader, Ticker } from "@/components/site/header";
