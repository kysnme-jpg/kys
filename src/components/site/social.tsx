"use client";

import { useEffect, useState } from "react";
import type { Stylist } from "@/lib/site-content";
import { socialPlatform } from "@/lib/site-content";

// ─── Social posts (Instagram / TikTok / Facebook) ────────────────────────────
// Shown with each platform's official embed, from a link staff paste in.

const SCRIPTS: Record<string, string> = {
  instagram: "https://www.instagram.com/embed.js",
  tiktok: "https://www.tiktok.com/embed.js",
};

function loadScript(src: string): Promise<void> {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement("script");
    s.src = src; s.async = true; s.onload = () => resolve(); s.onerror = () => resolve();
    document.body.appendChild(s);
  });
}

export function SocialPosts({ posts }: { posts: { url: string; caption: string }[] }) {
  useEffect(() => {
    const kinds = new Set(posts.map((p) => socialPlatform(p.url)));
    if (kinds.has("instagram")) loadScript(SCRIPTS.instagram).then(() => (window as any).instgrm?.Embeds?.process?.());
    if (kinds.has("tiktok")) {
      // TikTok's script scans the page when it loads; reload it to pick up new posts.
      document.querySelector(`script[src="${SCRIPTS.tiktok}"]`)?.remove();
      loadScript(SCRIPTS.tiktok);
    }
  }, [posts]);

  return (
    <div className="cc-social">
      {posts.map((p) => {
        const kind = socialPlatform(p.url);
        return (
          <figure key={p.url} className="cc-social-post">
            {kind === "instagram" && (
              <blockquote className="instagram-media" data-instgrm-permalink={p.url} data-instgrm-version="14" style={{ margin: 0, width: "100%", minWidth: 0 }}>
                <a href={p.url} target="_blank" rel="noopener noreferrer">View this post on Instagram</a>
              </blockquote>
            )}
            {kind === "tiktok" && (
              <blockquote className="tiktok-embed" cite={p.url} data-video-id={p.url.match(/video\/(\d+)/)?.[1] || undefined} style={{ margin: 0, maxWidth: "100%", minWidth: 0 }}>
                <section><a href={p.url} target="_blank" rel="noopener noreferrer">View this video on TikTok</a></section>
              </blockquote>
            )}
            {kind === "facebook" && (
              <iframe
                title={p.caption || "Facebook post"}
                src={`https://www.facebook.com/plugins/${/\/videos?\/|fb\.watch|\/reel\//.test(p.url) ? "video" : "post"}.php?href=${encodeURIComponent(p.url)}&show_text=true&width=500`}
                style={{ width: "100%", minHeight: 560, border: 0, overflow: "hidden", background: "#fff" }}
                allow="encrypted-media; picture-in-picture; web-share"
                loading="lazy"
              />
            )}
            {p.caption && <figcaption style={{ marginTop: 10, fontSize: 15, color: "var(--cc-body)" }}>{p.caption}</figcaption>}
          </figure>
        );
      })}
    </div>
  );
}

// ─── Stylists ────────────────────────────────────────────────────────────────

export function StylistProfile({ stylist, onClose }: { stylist: Stylist; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="cc-popup-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cc-popup" role="dialog" aria-modal="true" aria-label={stylist.name} style={{ width: "min(760px, 100%)" }}>
        <div className="cc-popup-photo" style={{ flexBasis: 280 }}>
          {stylist.photo ? <img src={stylist.photo} alt={stylist.name} /> : <div className="cc-ph cc-ph-dark" />}
        </div>
        <div className="cc-popup-body" style={{ alignItems: "flex-start", textAlign: "left" }}>
          <button type="button" className="cc-icon-btn" onClick={onClose} aria-label="Close" style={{ position: "absolute", top: 8, right: 8 }} autoFocus>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          {stylist.title && <p className="cc-eyebrow" style={{ marginTop: 8 }}>{stylist.title}</p>}
          <p className="cc-h2" style={{ margin: 0 }}>{stylist.name}</p>
          {stylist.specialties && <p style={{ margin: "10px 0 0", fontSize: 14, color: "var(--cc-berry)", fontWeight: 500 }}>{stylist.specialties}</p>}
          {stylist.bio && <p style={{ margin: "14px 0 0", fontSize: 16, lineHeight: 1.7, color: "var(--cc-body)", whiteSpace: "pre-line" }}>{stylist.bio}</p>}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
            <a href={`/services?service=styling&stylist=${encodeURIComponent(stylist.name)}#book`} className="cc-btn cc-btn-primary" onClick={onClose}>Book with {stylist.name.split(" ")[0]}</a>
            {stylist.instagram && <a href={stylist.instagram} target="_blank" rel="noopener noreferrer" className="cc-btn cc-btn-outline">Instagram</a>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StylistCards({ stylists }: { stylists: Stylist[] }) {
  const [open, setOpen] = useState<Stylist | null>(null);
  return (
    <>
      <div className="cc-boxes">
        {stylists.map((s) => (
          <button key={s.name} type="button" onClick={() => setOpen(s)} className="cc-box cc-stylist" aria-haspopup="dialog">
            <span className="cc-stylist-photo">{s.photo ? <img src={s.photo} alt="" /> : <span className="cc-ph cc-ph-dark" />}</span>
            <span style={{ display: "block", padding: "16px 4px 0" }}>
              <span className="cc-h3" style={{ display: "block", fontSize: 24 }}>{s.name}</span>
              {s.title && <span style={{ display: "block", fontSize: 14, color: "var(--cc-muted)", marginTop: 4 }}>{s.title}</span>}
              <span className="cc-service-cta" style={{ display: "block", marginTop: 10 }}>View profile →</span>
            </span>
          </button>
        ))}
      </div>
      {open && <StylistProfile stylist={open} onClose={() => setOpen(null)} />}
    </>
  );
}
