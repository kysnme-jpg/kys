import Link from "next/link";
import type { SiteContent } from "@/lib/site-content";
import type { SiteStore } from "@/lib/site";
import { Sparkles } from "@/components/site/sparkles";
import { LOGO } from "@/components/site/logo";


const NAV: [string, string][] = [
  ["Women", "/shop?dept=women"],
  ["Men", "/shop?dept=men"],
  ["Shoes & Accessories", "/shop?collection=accessories"],
  ["Services", "/services"],
  ["Consign", "/consign"],
  ["Events", "/events"],
  ["Gallery", "/gallery"],
  ["Sponsorship", "/sponsorship"],
  ["Testimonials", "/testimonials"],
  ["About", "/about"],
];

export function Ticker({ messages }: { messages: string[] }) {
  if (!messages.length) return null;
  const run = (hidden: boolean) => (
    <div aria-hidden={hidden || undefined}>
      {messages.map((m, i) => (
        <span key={i} style={{ display: "contents" }}>
          <span>{m}</span>
          <span className="cc-ticker-star" aria-hidden="true">✦</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="cc-ticker" role="region" aria-label="Store announcements">
      <div className="cc-ticker-track">
        {run(false)}
        {run(true)}
      </div>
    </div>
  );
}

const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);

export function SiteHeader({ current }: { current?: string }) {
  return (
    <header className="cc-header">
      <Sparkles count={6} seed={1} />
      <div className="cc-wrap cc-header-row cc-above">
        <Link href="/" className="cc-logo" aria-label="Classic Consigns by KYS — home">
          <img src={LOGO} alt="Classic Consigns by KYS" width={76} height={76} />
        </Link>
        <nav className="cc-nav" aria-label="Main">
          {NAV.map(([label, href]) => (
            <Link key={href} href={href} aria-current={current === label ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="cc-header-actions">
          <form action="/shop" role="search" style={{ display: "flex" }}>
            <details className="cc-search-pop" style={{ position: "relative" }}>
              <summary className="cc-icon-btn" aria-label="Search the shop" style={{ listStyle: "none" }}><SearchIcon /></summary>
              <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", width: "min(340px, 80vw)", background: "var(--cc-surface)", border: "1px solid var(--cc-line)", padding: 12, display: "flex", gap: 8, zIndex: 30 }}>
                <label className="cc-sr" htmlFor="cc-site-search">Search the shop</label>
                <input id="cc-site-search" name="q" type="search" className="cc-input" placeholder="Search brands, items…" />
                <button className="cc-btn cc-btn-primary" type="submit" style={{ minHeight: 48, padding: "0 16px" }}>Go</button>
              </div>
            </details>
          </form>
          <details className="cc-menu">
            <summary className="cc-icon-btn" aria-label="Menu">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </summary>
            <nav className="cc-menu-panel" aria-label="Menu">
              {NAV.map(([label, href]) => (
                <Link key={href} href={href}>{label}</Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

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
              {(store.address || "7214 Harford Road, Baltimore, Maryland 21234").split(",").map((part, i) => (
                <span key={i} style={{ display: "block" }}>{part.trim()}</span>
              ))}
              {store.phone && <a href={`tel:${tel}`} style={{ color: "var(--cc-gold-light)" }}>{store.phone}</a>}
            </p>
          </div>
          <div>
            <h2>Shop</h2>
            <ul>
              <li><Link href="/shop?dept=women">Women</Link></li>
              <li><Link href="/shop?dept=men">Men</Link></li>
              <li><Link href="/shop?collection=accessories">Shoes &amp; Accessories</Link></li>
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
              <li><Link href="/services">Book an appointment</Link></li>
              <li><Link href="/consign">Consign with us</Link></li>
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
