"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { LOGO } from "@/components/site/logo";
import { StylistProfile } from "@/components/site/social";
import type { Stylist } from "@/lib/site-content";

const STAR = "M12 0c.9 6.3 5.7 11.1 12 12-6.3.9-11.1 5.7-12 12-.9-6.3-5.7-11.1-12-12C6.3 11.1 11.1 6.3 12 0z";
const POPUP_KEY = "cc.popupSeen";

function remember(key: string) { try { localStorage.setItem(key, String(Date.now())); } catch {} }
function recall(key: string): number { try { return Number(localStorage.getItem(key) || 0); } catch { return 0; } }

async function post(url: string, body: unknown): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await res.json().catch(() => ({}));
    return res.ok ? { ok: true } : { ok: false, error: d.error || "Something went wrong. Please try again." };
  } catch {
    return { ok: false, error: "Couldn't connect. Check your internet connection and try again." };
  }
}

// ─── Email sign-up ───────────────────────────────────────────────────────────

export function SignupForm({ compact = false, onDone }: { compact?: boolean; onDone?: () => void }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [text, setText] = useState(false);
  const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await post("/api/site/subscribe", { firstName, lastName, email, phone, textOptIn: text, website: hp });
    setBusy(false);
    if (!r.ok) { setError(r.error || ""); return; }
    setDone(true); remember(POPUP_KEY);
    onDone?.();
  };

  const id = (k: string) => `cc-${compact ? "pop" : "band"}-${k}`;
  const field = (k: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div style={{ flex: compact ? "1 1 100%" : "1 1 220px", minWidth: 0 }}>
      <label className="cc-sr" htmlFor={id(k)}>{label}</label>
      <input id={id(k)} className="cc-input" required placeholder={label} style={{ width: "100%", border: "1.5px solid var(--cc-plum)" }} {...props} />
    </div>
  );

  if (done) return <p className="cc-success" role="status">You&apos;re on the list — thank you! Watch your inbox for new arrivals and events.</p>;
  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%", maxWidth: compact ? "100%" : 520, margin: compact ? 0 : "0 auto" }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {field("first", "First name", { autoComplete: "given-name", value: firstName, onChange: (e) => setFirstName(e.target.value), maxLength: 60 })}
        {field("last", "Last name", { autoComplete: "family-name", value: lastName, onChange: (e) => setLastName(e.target.value), maxLength: 60 })}
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {field("email", "Email address", { type: "email", autoComplete: "email", value: email, onChange: (e) => setEmail(e.target.value) })}
        {field("phone", "Phone number", { type: "tel", autoComplete: "tel", value: phone, onChange: (e) => setPhone(e.target.value) })}
      </div>
      <input className="cc-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
      <label className="cc-check" style={{ alignSelf: compact ? "flex-start" : "center" }}>
        <input type="checkbox" checked={text} onChange={(e) => setText(e.target.checked)} /> Text me about events &amp; sales too (optional)
      </label>
      {text && <p style={{ margin: 0, fontSize: 12, color: "var(--cc-muted)", textAlign: compact ? "left" : "center" }}>Message &amp; data rates may apply. Reply STOP to opt out.</p>}
      <button className="cc-btn cc-btn-dark" type="submit" disabled={busy} style={{ width: compact ? "100%" : undefined, alignSelf: compact ? "stretch" : "center" }}>
        {busy ? "Joining…" : compact ? "Join the list" : "Sign me up"}
      </button>
      {error && <p className="cc-error" role="alert">{error}</p>}
    </form>
  );
}

export function SignupPopup({ headline, offer, photo }: { headline: string; offer: string; photo: string }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const close = () => { remember(POPUP_KEY); setOpen(false); };

  const pathname = usePathname();
  useEffect(() => {
    // Once every 30 days at most, and only after the visitor has looked around:
    // at least 25 seconds on the site AND either a second page or scrolling
    // halfway down this one. Never on the first glance.
    if (Date.now() - recall(POPUP_KEY) < 30 * 24 * 3600 * 1000) return;
    let views = 1, start = Date.now();
    try {
      views = Number(sessionStorage.getItem("cc.views") || 0) + 1;
      sessionStorage.setItem("cc.views", String(views));
      start = Number(sessionStorage.getItem("cc.start") || 0) || Date.now();
      sessionStorage.setItem("cc.start", String(start));
    } catch {}
    let scrolled = false;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= 0.5) scrolled = true;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const t = setInterval(() => {
      if (Date.now() - start >= 25000 && (views >= 2 || scrolled)) { setOpen(true); clearInterval(t); }
    }, 1000);
    return () => { clearInterval(t); window.removeEventListener("scroll", onScroll); };
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  return (
    <div className="cc-popup-backdrop" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="cc-popup" role="dialog" aria-modal="true" aria-labelledby="cc-popup-title">
        <div className="cc-popup-photo">
          {photo ? <img src={photo} alt="" /> : <div className="cc-ph cc-ph-dark"><img src={LOGO} alt="" /></div>}
        </div>
        <div className="cc-popup-body">
          {[["10%", "8%", 18], ["14%", "90%", 22], ["86%", "10%", 14], ["88%", "92%", 18]].map(([t, l, s], i) => (
            <svg key={i} className="cc-spark" style={{ top: t as string, left: l as string, width: s as number, height: s as number, animationDelay: `${i * 0.7}s` }} viewBox="0 0 24 24" aria-hidden="true"><path d={STAR} fill="#C9A24B" /></svg>
          ))}
          <button ref={closeRef} type="button" className="cc-icon-btn" onClick={close} aria-label="Close" style={{ position: "absolute", top: 8, right: 8 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          <img src={LOGO} alt="" style={{ height: 64, width: "auto" }} />
          <h2 id="cc-popup-title" className="cc-h2" style={{ margin: "10px 0 0", fontSize: 34, color: "var(--cc-berry)" }}>{headline}</h2>
          <p style={{ margin: "8px 0 18px", fontSize: 16, lineHeight: 1.55, color: "var(--cc-body)" }}>{offer}</p>
          <SignupForm compact onDone={() => setTimeout(() => setOpen(false), 2500)} />
          <button type="button" onClick={close} style={{ marginTop: 6, minHeight: 44, border: 0, background: "transparent", color: "var(--cc-body)", fontFamily: "inherit", fontSize: 14, textDecoration: "underline", cursor: "pointer" }}>
            No thanks, just browsing
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Music ───────────────────────────────────────────────────────────────────

export function MusicButton({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const toggle = async () => {
    const a = audio.current;
    if (!a) return;
    if (on) { a.pause(); setOn(false); return; }
    a.volume = 0.5;
    try { await a.play(); setOn(true); } catch { setOn(false); }
  };
  return (
    <>
      <audio ref={audio} src={src} loop preload="none" />
      <button type="button" onClick={toggle} aria-pressed={on} className="cc-btn cc-btn-gold" style={{ minHeight: 44, padding: "0 18px", letterSpacing: "0.08em", textTransform: "none", fontWeight: 500, borderRadius: 22 }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>
        {on ? "Pause music" : "Play music"}
      </button>
    </>
  );
}

// ─── Item photos ─────────────────────────────────────────────────────────────

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
  </svg>
);

/** Full-screen photo viewer: arrows, swipe, Esc to close. */
export function Lightbox({ photos, index, title, onIndex, onClose }: { photos: string[]; index: number; title: string; onIndex: (i: number) => void; onClose: () => void }) {
  const n = photos.length;
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const go = (k: number) => onIndex(((k % n) + n) % n);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && n > 1) onIndex((index - 1 + n) % n);
      else if (e.key === "ArrowRight" && n > 1) onIndex((index + 1) % n);
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [index, n, onClose, onIndex]);

  return (
    <div className="cc-lightbox" role="dialog" aria-modal="true" aria-label={`${title} — photo ${index + 1} of ${n}`}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current == null || n < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}>
      <img src={photos[index]} alt={`${title} — photo ${index + 1} of ${n}`} className="cc-lightbox-img" />
      <button ref={closeRef} type="button" className="cc-lightbox-btn cc-lightbox-close" onClick={onClose} aria-label="Close">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {n > 1 && (
        <>
          <button type="button" className="cc-lightbox-btn cc-lightbox-prev" onClick={() => go(index - 1)} aria-label="Previous photo"><Chevron dir="left" /></button>
          <button type="button" className="cc-lightbox-btn cc-lightbox-next" onClick={() => go(index + 1)} aria-label="Next photo"><Chevron dir="right" /></button>
          <p className="cc-lightbox-count" aria-hidden="true">{index + 1} / {n}</p>
        </>
      )}
    </div>
  );
}

export function ItemPhotos({ photos, title }: { photos: string[]; title: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const n = photos.length;
  if (n === 0) {
    return <div className="cc-main-photo"><div className="cc-ph"><img src={LOGO} alt="" /></div></div>;
  }
  const go = (k: number) => setI(((k % n) + n) % n);
  return (
    <div className="cc-gallery">
      {n > 1 && (
        <div className="cc-thumbs">
          {photos.map((p, k) => (
            <button key={p + k} type="button" className="cc-thumb" aria-pressed={k === i} aria-label={`Photo ${k + 1} of ${n}`} onClick={() => go(k)}>
              <img src={p} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <div className="cc-main-photo">
        <button type="button" className="cc-zoom" onClick={() => setZoom(true)} aria-label={`Enlarge photo ${i + 1} of ${n}`}>
          <img src={photos[i]} alt={`${title} — photo ${i + 1} of ${n}`} />
          <span className="cc-zoom-hint" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5M11 8v6M8 11h6" /></svg>
            Tap to enlarge
          </span>
        </button>
        {n > 1 && (
          <>
            <button type="button" className="cc-arrow cc-arrow-prev" onClick={() => go(i - 1)} aria-label="Previous photo"><Chevron dir="left" /></button>
            <button type="button" className="cc-arrow cc-arrow-next" onClick={() => go(i + 1)} aria-label="Next photo"><Chevron dir="right" /></button>
          </>
        )}
      </div>
      {zoom && <Lightbox photos={photos} index={i} title={title} onIndex={setI} onClose={() => setZoom(false)} />}
    </div>
  );
}

/** A gallery photo that opens full screen when tapped. */
/** A photo that opens full screen when tapped. `whole` shows the entire picture at its own shape (no cropping). */
export function ZoomableImage({ src, alt, whole = false }: { src: string; alt: string; whole?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="cc-zoom" onClick={() => setOpen(true)} aria-label={`Enlarge: ${alt}`}>
        <img src={src} alt={alt} loading="lazy" style={whole ? { width: "100%", height: "auto", display: "block" } : { width: "100%", height: "100%", objectFit: "cover" }} />
        <span className="cc-zoom-hint" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5M11 8v6M8 11h6" /></svg>
        </span>
      </button>
      {open && <Lightbox photos={[src]} index={0} title={alt} onIndex={() => {}} onClose={() => setOpen(false)} />}
    </>
  );
}

// ─── Booking / hold request ──────────────────────────────────────────────────

export function RequestForm({ kind, services = [], initialService = "", itemId, itemTitle, today, times = [], stylists = [], stylistService = "", initialStylist = "" }: {
  kind: "SERVICE" | "HOLD";
  services?: string[];
  initialService?: string;
  /** Stylists to choose from when the service is `stylistService`. */
  stylists?: Stylist[];
  stylistService?: string;
  initialStylist?: string;
  itemId?: string;
  itemTitle?: string;
  today: string;
  times?: string[];
}) {
  const [stylist, setStylist] = useState(stylists.some((x) => x.name === initialStylist) ? initialStylist : "");
  const [profile, setProfile] = useState<Stylist | null>(null);
  const [f, setF] = useState({ service: initialService || services[0] || "", date: "", time: "", firstName: "", lastName: "", email: "", phone: "", note: "", website: "" });
  const [byEmail, setByEmail] = useState(true);
  const [byText, setByText] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const withStylist = kind === "SERVICE" && f.service === stylistService && stylist ? { stylist } : {};
    const r = await post("/api/site/request", { kind, itemId, ...f, ...withStylist, notifyEmail: byEmail, notifyText: byText });
    setBusy(false);
    if (!r.ok) { setError(r.error || ""); return; }
    setDone(true);
  };

  if (done) {
    return (
      <div className="cc-success" role="status">
        <strong>Thank you, {f.firstName}!</strong> We received your {kind === "HOLD" ? `request to hold ${itemTitle || "this item"}` : "request"} and will be in touch shortly to confirm
        {byEmail && f.email ? " — check your email" : ""}{byText && f.phone ? `${byEmail && f.email ? " and" : " — watch for"} a text` : ""}.
      </div>
    );
  }

  const id = (s: string) => `cc-${kind.toLowerCase()}-${s}`;
  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {kind === "SERVICE" && services.length > 0 && (
        <label className="cc-label" htmlFor={id("service")}>Service
          <select id={id("service")} className="cc-select" value={f.service} onChange={set("service")}>
            {services.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      )}
      {kind === "SERVICE" && stylists.length > 0 && f.service === stylistService && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label className="cc-label" htmlFor={id("stylist")}>Stylist
            <select id={id("stylist")} className="cc-select" value={stylist} onChange={(e) => setStylist(e.target.value)}>
              <option value="">No preference</option>
              {stylists.map((x) => <option key={x.name} value={x.name}>{x.name}{x.title ? ` — ${x.title}` : ""}</option>)}
            </select>
          </label>
          {(() => {
            const x = stylists.find((y) => y.name === stylist);
            return x ? (
              <div className="cc-stylist-pick">
                {x.photo ? <img src={x.photo} alt="" /> : null}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 600 }}>{x.name}</p>
                  {x.title && <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--cc-muted)" }}>{x.title}</p>}
                  {x.bio && <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--cc-body)", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{x.bio}</p>}
                </div>
                <button type="button" className="cc-btn cc-btn-outline" style={{ minHeight: 44, padding: "0 16px" }} onClick={() => setProfile(x)}>View profile</button>
              </div>
            ) : null;
          })()}
          {profile && <StylistProfile stylist={profile} onClose={() => setProfile(null)} />}
        </div>
      )}
      {kind === "SERVICE" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
          <label className="cc-label" htmlFor={id("date")}>Preferred day
            <input id={id("date")} className="cc-input" type="date" min={today} value={f.date} onChange={set("date")} />
          </label>
          <label className="cc-label" htmlFor={id("time")}>Preferred time
            {times.length ? (
              <select id={id("time")} className="cc-select" value={f.time} onChange={set("time")}>
                <option value="">Any time</option>
                {times.map((t) => <option key={t}>{t}</option>)}
              </select>
            ) : (
              <input id={id("time")} className="cc-input" value={f.time} onChange={set("time")} placeholder="e.g. 2 pm" />
            )}
          </label>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
        <label className="cc-label" htmlFor={id("first")}>First name
          <input id={id("first")} className="cc-input" required autoComplete="given-name" value={f.firstName} onChange={set("firstName")} />
        </label>
        <label className="cc-label" htmlFor={id("last")}>Last name
          <input id={id("last")} className="cc-input" autoComplete="family-name" value={f.lastName} onChange={set("lastName")} />
        </label>
      </div>
      <label className="cc-label" htmlFor={id("email")}>Email
        <input id={id("email")} className="cc-input" type="email" autoComplete="email" value={f.email} onChange={set("email")} />
      </label>
      <label className="cc-label" htmlFor={id("phone")}>Mobile phone
        <input id={id("phone")} className="cc-input" type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} />
      </label>
      <label className="cc-label" htmlFor={id("note")}>{kind === "HOLD" ? "Questions or notes (optional)" : "Anything we should know? (optional)"}
        <textarea id={id("note")} className="cc-textarea" value={f.note} onChange={set("note")} maxLength={1000} />
      </label>
      <input className="cc-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={f.website} onChange={set("website")} />
      <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
        <legend style={{ padding: 0, marginBottom: 4, fontSize: 14, color: "var(--cc-body)" }}>Send my confirmation by</legend>
        <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
          <label className="cc-check"><input type="checkbox" checked={byEmail} onChange={(e) => setByEmail(e.target.checked)} /> Email</label>
          <label className="cc-check"><input type="checkbox" checked={byText} onChange={(e) => setByText(e.target.checked)} /> Text message</label>
        </div>
        {byText && <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--cc-muted)" }}>Message &amp; data rates may apply. Reply STOP to opt out.</p>}
      </fieldset>
      {error && <p className="cc-error" role="alert">{error}</p>}
      <button className="cc-btn cc-btn-primary" type="submit" disabled={busy}>
        {busy ? "Sending…" : kind === "HOLD" ? "Request a hold" : "Request appointment"}
      </button>
    </form>
  );
}
