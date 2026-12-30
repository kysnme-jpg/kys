"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "@/components/site/sparkles";
import { LOGO } from "@/components/site/logo";

// Six top-level links; Shop and About open small menus. Everything else is in
// the footer. The phone menu and search are real buttons (announced to screen
// readers with their open/closed state).
type NavItem = { label: string; href: string; children?: [string, string][] };
export const NAV: NavItem[] = [
  { label: "Shop", href: "/shop", children: [["New arrivals", "/shop"], ["Women", "/shop?dept=women"], ["Men", "/shop?dept=men"], ["Shoes & Accessories", "/shop?collection=accessories"], ["Luxury", "/shop?collection=luxury"]] },
  { label: "Consign", href: "/consign" },
  { label: "Services", href: "/services" },
  { label: "Events", href: "/events" },
  { label: "About", href: "/about", children: [["Our story", "/about"], ["Gallery", "/gallery"], ["Testimonials", "/testimonials"], ["Sponsorship", "/sponsorship"]] },
  { label: "Contact", href: "/contact" },
];

const isCurrent = (path: string, item: NavItem) =>
  path === item.href || path.startsWith(item.href + "/") || (item.children || []).some(([, h]) => h.split("?")[0] === path);

const Icon = ({ d, size = 22 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const SEARCH = "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-3.5-3.5";
const MENU = "M4 7h16M4 12h16M4 17h16";
const CLOSE = "M6 6l12 12M18 6L6 18";
const PHONE = "M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2";

export function SiteHeader({ phone }: { phone?: string | null }) {
  const path = usePathname();
  const [open, setOpen] = useState<"menu" | "search" | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const tel = (phone || "").replace(/[^\d+]/g, "");

  // Close the menu/search when the page changes.
  const [openedOn, setOpenedOn] = useState(path);
  if (openedOn !== path) { setOpenedOn(path); setOpen(null); }
  useEffect(() => {
    if (open === "search") searchRef.current?.focus();
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const toggle = (which: "menu" | "search") => setOpen((o) => (o === which ? null : which));

  return (
    <header className="cc-header">
      <Sparkles count={6} seed={1} />
      <div className="cc-wrap cc-header-row cc-above">
        <Link href="/" className="cc-logo" aria-label="Classic Consigns by KYS — home">
          <img src={LOGO} alt="Classic Consigns by KYS" width={76} height={76} />
        </Link>
        <nav className="cc-nav" aria-label="Main">
          {NAV.map((item) => (
            <div key={item.label} className="cc-nav-item">
              <Link href={item.href} aria-current={isCurrent(path, item) ? "page" : undefined}>
                {item.label}{item.children && <span aria-hidden="true" className="cc-caret">▾</span>}
              </Link>
              {item.children && (
                <ul className="cc-sub" aria-label={item.label}>
                  {item.children.map(([label, href]) => <li key={href + label}><Link href={href}>{label}</Link></li>)}
                </ul>
              )}
            </div>
          ))}
        </nav>
        <div className="cc-header-actions">
          {tel && (
            <a href={`tel:${tel}`} className="cc-icon-btn cc-call" aria-label={`Call the boutique: ${phone}`}>
              <Icon d={PHONE} size={20} /><span className="cc-call-num">{phone}</span>
            </a>
          )}
          <button type="button" className="cc-icon-btn" aria-label="Search the shop" aria-expanded={open === "search"} aria-controls="cc-search-panel" onClick={() => toggle("search")}>
            <Icon d={SEARCH} size={20} />
          </button>
          <button type="button" className="cc-icon-btn cc-menu-btn" aria-label={open === "menu" ? "Close menu" : "Open menu"} aria-expanded={open === "menu"} aria-controls="cc-menu-panel" onClick={() => toggle("menu")}>
            <Icon d={open === "menu" ? CLOSE : MENU} />
          </button>
        </div>
      </div>

      <div id="cc-search-panel" className="cc-search-panel" hidden={open !== "search"}>
        <form action="/shop" role="search" className="cc-wrap" style={{ display: "flex", gap: 8 }}>
          <label className="cc-sr" htmlFor="cc-site-search">Search the shop</label>
          <input ref={searchRef} id="cc-site-search" name="q" type="search" className="cc-input" placeholder="Search brands, items…" />
          <button className="cc-btn cc-btn-primary" type="submit" style={{ minHeight: 48, padding: "0 18px" }}>Search</button>
        </form>
      </div>

      <nav id="cc-menu-panel" className="cc-menu-panel" aria-label="Menu" hidden={open !== "menu"}>
        {NAV.map((item) => (
          <div key={item.label}>
            <Link href={item.href} className="cc-menu-top" aria-current={isCurrent(path, item) ? "page" : undefined}>{item.label}</Link>
            {item.children && (
              <ul className="cc-menu-sub">
                {item.children.filter(([, h]) => h !== item.href).map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}
              </ul>
            )}
          </div>
        ))}
        {tel && <a href={`tel:${tel}`} className="cc-menu-top">Call us · {phone}</a>}
      </nav>
    </header>
  );
}

/** The announcement bar, with a pause button (it also stops for reduced-motion users). */
export function Ticker({ messages }: { messages: string[] }) {
  const [paused, setPaused] = useState(false);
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
    <div className={`cc-ticker${paused ? " cc-ticker-paused" : ""}`} role="region" aria-label="Store announcements">
      <div className="cc-ticker-viewport">
        <div className="cc-ticker-track">
          {run(false)}
          {run(true)}
        </div>
      </div>
      <button type="button" className="cc-ticker-btn" onClick={() => setPaused((p) => !p)} aria-pressed={paused}
        aria-label={paused ? "Play announcements" : "Pause announcements"}>
        {paused
          ? <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z" fill="currentColor" /></svg>
          : <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>}
      </button>
    </div>
  );
}
