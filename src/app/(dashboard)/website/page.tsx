"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExternalLink, ImagePlus, Trash2, Plus, CheckCircle2, Film, FileText, Music, Eye, EyeOff, RotateCcw, FlipHorizontal, X } from "lucide-react";
import type { SiteContent, Sponsor, Stylist, Testimonial } from "@/lib/site-content";
import { SPONSOR_KINDS, TESTIMONIAL_SOURCES, CONSIGN_TERM_SUGGESTIONS, socialPlatform } from "@/lib/site-content";
import { VisitorsTab } from "@/components/website/visitors-tab";
import { RequestReply, type RequestReplyData } from "@/components/website/request-reply";

type Tab = "photos" | "home" | "shop" | "hours" | "consign" | "sponsors" | "stylists" | "testimonials" | "gallery" | "requests" | "visitors";
const TABS: [Tab, string][] = [["photos", "Photos"], ["home", "Home page"], ["shop", "Shop"], ["hours", "Hours & events"], ["consign", "Consign page"], ["sponsors", "Sponsors & social"], ["stylists", "Stylists"], ["testimonials", "Testimonials"], ["gallery", "Gallery"], ["requests", "Requests"], ["visitors", "Visitors"]];

interface GalleryPost { id: string; title: string; description: string | null; mediaUrl: string; mediaType: string; eventDate: string | null; status: string; createdAt: string }
interface SiteRequest { id: string; kind: string; service: string | null; stylist?: string | null; itemId: string | null; itemTitle: string | null; date: string | null; time: string | null; firstName: string; lastName: string; email: string | null; phone: string | null; notifyEmail: boolean; notifyText: boolean; note: string | null; status: string; createdAt: string; replies?: RequestReplyData[] }

async function upload(file: File, kind: "image" | "video" | "pdf" | "audio"): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("kind", kind);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Upload failed");
  return d.url as string;
}

const card = "bg-surface border-[1.5px] border-line rounded-[22px] p-5 sm:p-6";
const h2 = "font-serif text-[24px] text-ink";
const hint = "text-[14px] text-[var(--muted)]";

/** One photo slot: shows the current photo with Replace / Remove, or an upload button. */
function PhotoSlot({ label, help, value, onChange, aspect = "4 / 3", flip, whole }: { label: string; help?: string; value: string; onChange: (url: string) => void; aspect?: string; flip?: boolean; whole?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true); setErr("");
    try { onChange(await upload(f, "image")); } catch (e: any) { setErr(e.message); }
    setBusy(false);
    if (input.current) input.current.value = "";
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[15px] font-semibold text-ink">{label}</p>
      {help && <p className={hint}>{help}</p>}
      <div className="relative rounded-2xl overflow-hidden border-[1.5px] border-dashed border-line bg-chip" style={{ aspectRatio: aspect }}>
        {value ? (
          whole ? (
            <>
              <span aria-hidden="true" className="absolute -inset-6 bg-cover bg-center" style={{ backgroundImage: `url("${value}")`, filter: "blur(18px) brightness(.75)" }} />
              <img src={value} alt="" className="absolute inset-0 w-full h-full object-contain object-top" />
            </>
          ) : (
            <img src={value} alt="" className="absolute inset-0 w-full h-full object-cover" style={flip ? { transform: "scaleX(-1)" } : undefined} />
          )
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[var(--muted)] hover:text-ink">
            <ImagePlus className="h-8 w-8" /><span className="text-[14px] font-semibold">{busy ? "Uploading…" : "Upload a photo"}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {value && (
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={busy}>{busy ? "Uploading…" : "Replace"}</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onChange("")}>Remove</Button>
        </div>
      )}
      {err && <p className="text-[14px] text-[var(--danger-ink)]">{err}</p>}
    </div>
  );
}

/** An editable list of short lines (banner messages, consign lists). */
// One designer per line. Keeps the text as typed while editing; saves the trimmed list.
function LuxuryBrands({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <textarea
      aria-label="Luxury brands, one per line"
      value={text}
      rows={14}
      onChange={(e) => { setText(e.target.value); onChange(e.target.value.split("\n").map((x) => x.trim()).filter(Boolean)); }}
      className="w-full rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3 text-[15px] text-ink focus:outline-none focus:border-accent"
    />
  );
}

function LineList({ items, onChange, placeholder, max = 10 }: { items: string[]; onChange: (v: string[]) => void; placeholder: string; max?: number }) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((t, i) => (
        <div key={i} className="flex gap-2">
          <Input value={t} onChange={(e) => onChange(items.map((x, k) => (k === i ? e.target.value : x)))} placeholder={placeholder} />
          <button type="button" aria-label="Remove line" onClick={() => onChange(items.filter((_, k) => k !== i))} className="h-11 w-11 shrink-0 rounded-full hover:bg-chip grid place-items-center text-[var(--muted)]"><Trash2 className="h-4 w-4" /></button>
        </div>
      ))}
      {items.length < max && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, ""])} className="self-start"><Plus className="h-4 w-4 mr-1" /> Add a line</Button>
      )}
    </div>
  );
}

export default function WebsitePage() {
  const [tab, setTab] = useState<Tab>("photos");
  const [c, setC] = useState<SiteContent | null>(null);
  const [canEdit, setCanEdit] = useState(true);
  const [smsReady, setSmsReady] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [counts, setCounts] = useState({ newRequests: 0, listedItems: 0, subscribers: 0, pendingGallery: 0 });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab") as Tab | null;
    if (t && TABS.some(([k]) => k === t)) setTab(t);
    fetch("/api/site/content").then((r) => r.json()).then((d) => {
      if (d.content) setC(d.content);
      setCanEdit(!!d.canEdit); setSmsReady(!!d.smsConfigured); setGoogleReady(!!d.googleConfigured);
      if (d.counts) setCounts(d.counts);
    });
  }, []);

  const update = (patch: Partial<SiteContent>) => { setC((prev) => (prev ? { ...prev, ...patch } : prev)); setDirty(true); setSaved(false); };

  const save = async () => {
    if (!c) return;
    setSaving(true); setError("");
    const res = await fetch("/api/site/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: c }) });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setError(d.error || "Couldn't save"); return; }
    setC(d.content); setDirty(false); setSaved(true);
  };

  if (!c) return <div className="px-11 pt-9 text-[15px] text-[var(--muted)]">Loading…</div>;
  const contentTab = tab !== "gallery" && tab !== "requests" && tab !== "visitors";

  return (
    <div className="px-11 pt-9 pb-40 max-[767px]:px-5 max-[767px]:pt-6 max-w-[1100px]">
      <p className="text-[15px] font-medium text-[var(--muted)] mb-1.5">Your public website</p>
      <div className="flex items-end justify-between gap-4 flex-wrap mb-5">
        <h1 className="font-serif text-[40px] sm:text-[52px] leading-none text-ink">Website</h1>
        <a href="/?site=1" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-ink text-[var(--panel-ink)] text-[15px] font-semibold">
          <ExternalLink className="h-4 w-4" /> View website
        </a>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          ["Items online", counts.listedItems, "Tick “List on public online shop” on an item"],
          ["New requests", counts.newRequests, "Bookings & holds to answer"],
          ["Email sign-ups", counts.subscribers, "Tagged “Website sign-up”"],
          ["Text alerts", smsReady ? "On" : "Not set up", smsReady ? "Texts are sent" : "Email only for now"],
        ].map(([label, value, sub]) => (
          <div key={label as string} className="rounded-2xl bg-chip px-4 py-3">
            <p className="text-[13px] text-[var(--muted)]">{label}</p>
            <p className="text-[24px] font-semibold text-ink leading-tight">{value}</p>
            <p className="text-[12px] text-[var(--muted)]">{sub}</p>
          </div>
        ))}
      </div>

      {!canEdit && <p className="rounded-2xl bg-chip px-4 py-3 text-[15px] text-ink mb-5">You can view website requests and the gallery. Only an owner or manager can change the website&apos;s content.</p>}

      <div role="tablist" className="flex gap-1 flex-wrap rounded-full bg-chip p-1 mb-6 w-fit max-w-full">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`h-10 px-4 rounded-full text-[15px] font-semibold transition-colors ${tab === k ? "bg-ink text-[var(--panel-ink)]" : "text-[var(--muted)] hover:text-ink"}`}>
            {label}{k === "requests" && counts.newRequests > 0 ? ` (${counts.newRequests})` : ""}
          </button>
        ))}
      </div>

      {tab === "photos" && (
        <div className="flex flex-col gap-5">
          <section className={card}>
            <h2 className={h2}>Home page photos</h2>
            <p className={`${hint} mt-1 mb-4`}>The large photo at the top of the home page. Add up to 8 — they take turns, each one gently floating while it shows (wide, landscape photos look best).</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...c.heroPhotos, ""].slice(0, 8).map((url, i) => (
                <PhotoSlot key={i + url} label={`Photo ${i + 1}`} value={url} aspect="16 / 9"
                  onChange={(u) => { const next = [...c.heroPhotos]; if (u) next[i] = u; else next.splice(i, 1); update({ heroPhotos: next.filter(Boolean) }); }} />
              ))}
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>Shop tiles</h2>
            <p className={`${hint} mt-1 mb-4`}>The three “Shop the boutique” tiles on the home page (tall, portrait photos look best). <b>Show the whole photo</b> keeps heads and feet in view; untick it to fill the tile edge to edge (the top and bottom may be cut off).</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {(["women", "men", "accessories"] as const).map((k) => (
                <div key={k} className="flex flex-col gap-2">
                  <PhotoSlot label={k === "accessories" ? "Shoes & Accessories" : k === "women" ? "Women" : "Men"} aspect="4 / 5" value={c.categoryPhotos[k]} whole={c.categoryFit[k]}
                    onChange={(u) => update({ categoryPhotos: { ...c.categoryPhotos, [k]: u } })} />
                  {c.categoryPhotos[k] && (
                    <label className="flex items-center gap-2 text-[15px] text-ink cursor-pointer min-h-11">
                      <input type="checkbox" className="h-5 w-5" checked={c.categoryFit[k]} aria-label={`Show the whole ${k} photo`}
                        onChange={(e) => update({ categoryFit: { ...c.categoryFit, [k]: e.target.checked } })} />
                      Show the whole photo
                    </label>
                  )}
                </div>
              ))}
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>About page</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-4">
              <div className="flex flex-col gap-2">
                <PhotoSlot label="Your portrait" help="Shown beside your bio." aspect="4 / 5" value={c.aboutPhoto} flip={c.aboutPhotoFlip} onChange={(u) => update({ aboutPhoto: u })} />
                {c.aboutPhoto && (
                  <label className="flex items-center gap-2 text-[15px] text-ink cursor-pointer min-h-11">
                    <input type="checkbox" className="h-5 w-5" checked={c.aboutPhotoFlip} onChange={(e) => update({ aboutPhotoFlip: e.target.checked })} />
                    <FlipHorizontal className="h-4 w-4" /> Flip photo (for selfies, so writing reads the right way)
                  </label>
                )}
              </div>
              <PhotoSlot label="Giving back photo" help="A makeover or community event." aspect="4 / 3" value={c.givingBackPhoto} onChange={(u) => update({ givingBackPhoto: u })} />
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>Email sign-up pop-up</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-4">
              <PhotoSlot label="Pop-up photo" help="Shown beside the sign-up box on larger screens." aspect="3 / 4" value={c.popup.photo} onChange={(u) => update({ popup: { ...c.popup, photo: u } })} />
            </div>
          </section>
        </div>
      )}

      {tab === "shop" && (
        <div className="flex flex-col gap-5">
          <section className={card}>
            <h2 className={h2}>Luxury</h2>
            <p className={`${hint} mt-1 mb-3`}>
              <b>Shop → Luxury</b> shows every item on the website that is <b>priced at or above the amount below</b> (any brand — e.g. a $350 Coach bag),
              plus every item whose <b>brand</b> (or title) is on the designer list, at any price.
            </p>
            <label className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink mb-4">
              Any item priced at least $
              <Input type="number" min={0} step={1} aria-label="Luxury minimum price" className="w-28"
                value={c.luxuryMinPrice ? String(c.luxuryMinPrice) : ""} placeholder="off"
                onChange={(e) => update({ luxuryMinPrice: Math.max(0, Math.round(Number(e.target.value) || 0)) })} />
              <span className="font-normal text-[var(--muted)] text-[14px]">(leave blank to use only the designer list)</span>
            </label>
            <p className="text-[15px] font-semibold text-ink mb-2">Designer list — one per line</p>
            <LuxuryBrands value={c.luxuryBrands} onChange={(v) => update({ luxuryBrands: v })} />
            <a href="/shop?collection=luxury" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-[14px] font-semibold text-accent underline">See the Luxury page ↗</a>
          </section>
        </div>
      )}

      {tab === "home" && (
        <div className="flex flex-col gap-5">
          <section className={card}>
            <h2 className={h2}>Scrolling sales banner</h2>
            <p className={`${hint} mt-1 mb-4`}>The messages that scroll across the top of every page — sales, events, news.</p>
            <LineList items={c.ticker} onChange={(v) => update({ ticker: v })} placeholder="e.g. 30% off all coats this weekend" />
          </section>
          <section className={card}>
            <h2 className={h2}>Style quotes</h2>
            <p className={`${hint} mt-1 mb-4`}>Shown one at a time in script lettering over the home page photo. Keep them short.</p>
            <div className="flex flex-col gap-3">
              {c.quotes.map((q, i) => (
                <div key={i} className="flex gap-2 flex-wrap sm:flex-nowrap">
                  <Input value={q.text} onChange={(e) => update({ quotes: c.quotes.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) })} placeholder="Quote" />
                  <Input value={q.by} onChange={(e) => update({ quotes: c.quotes.map((x, k) => (k === i ? { ...x, by: e.target.value } : x)) })} placeholder="Who said it (optional)" className="sm:max-w-[220px]" />
                  <button type="button" aria-label="Remove quote" onClick={() => update({ quotes: c.quotes.filter((_, k) => k !== i) })} className="h-11 w-11 shrink-0 rounded-full hover:bg-chip grid place-items-center text-[var(--muted)]"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              {c.quotes.length < 12 && <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => update({ quotes: [...c.quotes, { text: "", by: "" }] })}><Plus className="h-4 w-4 mr-1" /> Add a quote</Button>}
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>Background music</h2>
            <p className={`${hint} mt-1 mb-4`}>Optional. Visitors see a “Play music” button (browsers never let music start on its own). Use a track you have the rights to play for your business — for example royalty-free music.</p>
            <MediaField kind="audio" accept="audio/mpeg,audio/mp4,.mp3,.m4a" icon={<Music className="h-4 w-4" />} label="Upload music (MP3)" value={c.musicUrl} onChange={(u) => update({ musicUrl: u })}
              preview={(u) => <audio src={u} controls className="w-full max-w-md" />} />
          </section>
          <section className={card}>
            <h2 className={h2}>Google reviews badge</h2>
            <p className={`${hint} mt-1 mb-4`}>Shown on the home page. Once Google reviews are connected (see the Testimonials tab) the live rating and count replace these automatically; until then update them now and then. Leave the rating blank to hide the badge.</p>
            <div className="grid grid-cols-2 sm:grid-cols-[140px_160px_1fr] gap-3">
              <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Rating<Input value={c.google.rating} onChange={(e) => update({ google: { ...c.google, rating: e.target.value } })} placeholder="4.9" /></label>
              <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Number of reviews<Input value={c.google.reviewCount} onChange={(e) => update({ google: { ...c.google, reviewCount: e.target.value } })} placeholder="128" /></label>
              <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)] col-span-2 sm:col-span-1">Link to your Google profile<Input value={c.google.url} onChange={(e) => update({ google: { ...c.google, url: e.target.value } })} placeholder="Leave blank to use Google Maps" /></label>
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>Email sign-up pop-up</h2>
            <label className="flex items-center gap-3 text-[15px] text-ink mt-3 cursor-pointer min-h-11">
              <input type="checkbox" className="h-5 w-5" checked={c.popup.enabled} onChange={(e) => update({ popup: { ...c.popup, enabled: e.target.checked } })} />
              Show the pop-up to new visitors (once a month, a few seconds after they arrive)
            </label>
            <div className="grid grid-cols-1 gap-3 mt-3">
              <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Headline (script lettering)<Input value={c.popup.headline} onChange={(e) => update({ popup: { ...c.popup, headline: e.target.value } })} /></label>
              <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Offer / message<Input value={c.popup.offer} onChange={(e) => update({ popup: { ...c.popup, offer: e.target.value } })} placeholder="e.g. Join for first look at new arrivals and 10% off your next visit" /></label>
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>Social links</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
              {(["instagram", "facebook", "tiktok"] as const).map((k) => (
                <label key={k} className="flex flex-col gap-1 text-[14px] text-[var(--muted)] capitalize">{k === "tiktok" ? "TikTok" : k}
                  <Input value={c.social[k]} onChange={(e) => update({ social: { ...c.social, [k]: e.target.value } })} placeholder="https://…" />
                </label>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "hours" && (
        <div className="flex flex-col gap-5">
          <section className={card}>
            <h2 className={h2}>Hours</h2>
            <p className={`${hint} mt-1 mb-4`}>Shown in the footer and on the About, Events and Services pages.</p>
            <div className="flex flex-col gap-2">
              {c.hours.map((h, i) => (
                <div key={i} className="flex gap-2">
                  <Input value={h.days} onChange={(e) => update({ hours: c.hours.map((x, k) => (k === i ? { ...x, days: e.target.value } : x)) })} placeholder="Days" />
                  <Input value={h.hours} onChange={(e) => update({ hours: c.hours.map((x, k) => (k === i ? { ...x, hours: e.target.value } : x)) })} placeholder="Hours" />
                  <button type="button" aria-label="Remove line" onClick={() => update({ hours: c.hours.filter((_, k) => k !== i) })} className="h-11 w-11 shrink-0 rounded-full hover:bg-chip grid place-items-center text-[var(--muted)]"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => update({ hours: [...c.hours, { days: "", hours: "" }] })}><Plus className="h-4 w-4 mr-1" /> Add a line</Button>
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>Parking &amp; getting here</h2>
            <p className={`${hint} mt-1 mb-4`}>Shown on the Contact page under the map. The phone number and email shown on the website come from <strong>Settings → Store Information</strong>.</p>
            <textarea value={c.parking} onChange={(e) => update({ parking: e.target.value })} rows={2} maxLength={300} placeholder="e.g. Free street parking on Harford Road and in the lot behind the building." aria-label="Parking and getting here" className="rounded-xl border-[1.5px] border-line bg-surface px-3 py-2 text-[16px] text-ink focus:outline-none focus:border-accent" style={{ width: "100%" }} />
          </section>
          <section className={card}>
            <h2 className={h2}>Events</h2>
            <p className={`${hint} mt-1 mb-4`}>Pop-ups, fashion shows, Sip &amp; Shop nights. Past events drop off the website on their own.</p>
            <div className="flex flex-col gap-3">
              {c.events.map((e, i) => (
                <div key={i} className="grid grid-cols-2 sm:grid-cols-[150px_1fr_140px_1fr_44px] gap-2 items-center">
                  <Input type="date" value={e.date} onChange={(ev) => update({ events: c.events.map((x, k) => (k === i ? { ...x, date: ev.target.value } : x)) })} aria-label="Date" />
                  <Input value={e.title} onChange={(ev) => update({ events: c.events.map((x, k) => (k === i ? { ...x, title: ev.target.value } : x)) })} placeholder="Event name" />
                  <Input value={e.time} onChange={(ev) => update({ events: c.events.map((x, k) => (k === i ? { ...x, time: ev.target.value } : x)) })} placeholder="Time" />
                  <Input value={e.location} onChange={(ev) => update({ events: c.events.map((x, k) => (k === i ? { ...x, location: ev.target.value } : x)) })} placeholder="Location" />
                  <button type="button" aria-label="Remove event" onClick={() => update({ events: c.events.filter((_, k) => k !== i) })} className="h-11 w-11 rounded-full hover:bg-chip grid place-items-center text-[var(--muted)]"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => update({ events: [...c.events, { date: "", title: "", time: "", location: "7214 Harford Road" }] })}><Plus className="h-4 w-4 mr-1" /> Add an event</Button>
              <p className={hint}>An event needs a date and a name to show on the website.</p>
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>Text me new requests</h2>
            <p className={`${hint} mt-1 mb-4`}>
              Booking and hold requests are always emailed to your notification address. Add a mobile number to also get a text
              {smsReady ? "." : " — texts start once text messaging is set up (see the Admin Guide)."}
            </p>
            <Input value={c.alertPhone} onChange={(e) => update({ alertPhone: e.target.value })} placeholder="Mobile number" type="tel" className="max-w-xs" />
          </section>
        </div>
      )}

      {tab === "consign" && (
        <div className="flex flex-col gap-5">
          <section className={card}>
            <h2 className={h2}>Consignment agreement</h2>
            <p className={`${hint} mt-1 mb-4`}>Upload your agreement as a PDF. The Consign page shows a “Download the agreement” button.</p>
            <MediaField kind="pdf" accept="application/pdf" icon={<FileText className="h-4 w-4" />} label="Upload agreement (PDF)" value={c.agreementUrl} onChange={(u) => update({ agreementUrl: u })}
              preview={(u) => <a href={u} target="_blank" rel="noopener noreferrer" className="text-accent font-semibold underline">Open the current agreement</a>} />
          </section>
          <section className={card}>
            <h2 className={h2}>Terms at a glance</h2>
            <p className={`${hint} mt-1 mb-4`}>The first things consignors ask — shown near the top of the Consign page. Leave empty to hide the section.</p>
            <div className="flex flex-col gap-3">
              {c.consignTerms.map((t, i) => {
                const edit = (patch: Partial<typeof t>) => update({ consignTerms: c.consignTerms.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="grid sm:grid-cols-[200px_1fr_44px] gap-2 items-start">
                    <Input value={t.label} onChange={(e) => edit({ label: e.target.value })} placeholder="e.g. Your share" aria-label="Term" />
                    <textarea value={t.text} onChange={(e) => edit({ text: e.target.value })} rows={2} maxLength={400} placeholder="e.g. You receive 50% of the selling price." aria-label={`${t.label || "Term"} details`} className="rounded-xl border-[1.5px] border-line bg-surface px-3 py-2 text-[16px] text-ink focus:outline-none focus:border-accent" />
                    <button type="button" aria-label="Remove term" onClick={() => update({ consignTerms: c.consignTerms.filter((_, k) => k !== i) })} className="h-11 w-11 rounded-full hover:bg-chip grid place-items-center text-[var(--muted)]"><Trash2 className="h-4 w-4" /></button>
                  </div>
                );
              })}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => update({ consignTerms: [...c.consignTerms, { label: "", text: "" }] })}><Plus className="h-4 w-4 mr-1" /> Add a term</Button>
                {c.consignTerms.length === 0 && (
                  <Button type="button" variant="outline" size="sm" onClick={() => update({ consignTerms: CONSIGN_TERM_SUGGESTIONS.map((label) => ({ label, text: "" })) })}>Start with the usual 5</Button>
                )}
              </div>
              <p className={hint}>Terms with no details aren&apos;t shown or saved.</p>
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>What we take</h2>
            <div className="mt-3"><LineList items={c.consignTake} onChange={(v) => update({ consignTake: v })} placeholder="e.g. Designer handbags" max={20} /></div>
          </section>
          <section className={card}>
            <h2 className={h2}>What we don&apos;t take</h2>
            <div className="mt-3"><LineList items={c.consignDontTake} onChange={(v) => update({ consignDontTake: v })} placeholder="e.g. Items with stains or odors" max={20} /></div>
          </section>
        </div>
      )}

      {tab === "sponsors" && (
        <div className="flex flex-col gap-5">
          <section className={card}>
            <h2 className={h2}>Sponsors &amp; partners</h2>
            <p className={`${hint} mt-1 mb-4`}>Shown on the website&apos;s <strong>Sponsorship</strong> page, grouped by type. Add a logo, a short description and a link to their website.</p>
            <div className="flex flex-col gap-4">
              {c.sponsors.map((sp, i) => {
                const edit = (patch: Partial<Sponsor>) => update({ sponsors: c.sponsors.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-4 rounded-2xl border-[1.5px] border-line p-4">
                    <PhotoSlot label="Logo" aspect="4 / 3" value={sp.logo} onChange={(u) => edit({ logo: u })} />
                    <div className="flex flex-col gap-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Name<Input value={sp.name} onChange={(e) => edit({ name: e.target.value })} placeholder="e.g. Harford Road Bakery" /></label>
                        <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Type
                          <select value={sp.kind} onChange={(e) => edit({ kind: e.target.value })} className="h-11 rounded-xl border-[1.5px] border-line bg-surface px-3 text-[16px] text-ink">
                            {SPONSOR_KINDS.map((k) => <option key={k}>{k}</option>)}
                          </select>
                        </label>
                      </div>
                      <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Website link (optional)<Input value={sp.url} onChange={(e) => edit({ url: e.target.value })} placeholder="https://…" /></label>
                      <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Description (optional)
                        <textarea value={sp.description} onChange={(e) => edit({ description: e.target.value })} rows={2} maxLength={600} className="rounded-xl border-[1.5px] border-line bg-surface px-3 py-2 text-[16px] text-ink focus:outline-none focus:border-accent" />
                      </label>
                      <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => update({ sponsors: c.sponsors.filter((_, k) => k !== i) })}><Trash2 className="h-4 w-4 mr-1" /> Remove</Button>
                    </div>
                  </div>
                );
              })}
              <Button type="button" variant="outline" className="self-start" onClick={() => update({ sponsors: [...c.sponsors, { name: "", kind: "Sponsor", logo: "", description: "", url: "" }] })}><Plus className="h-4 w-4 mr-1" /> Add a sponsor or partner</Button>
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>Posts from Facebook, Instagram &amp; TikTok</h2>
            <p className={`${hint} mt-1 mb-4`}>
              Paste the link to a post (open the post → Share → Copy link). It appears on the Sponsorship page just as it looks on that platform — photo, video and caption. The post must be public.
            </p>
            <div className="flex flex-col gap-3">
              {c.socialPosts.map((sp, i) => {
                const kind = sp.url ? socialPlatform(sp.url) : null;
                return (
                  <div key={i} className="flex gap-2 flex-wrap sm:flex-nowrap items-start">
                    <div className="flex-1 min-w-[220px]">
                      <Input value={sp.url} onChange={(e) => update({ socialPosts: c.socialPosts.map((x, k) => (k === i ? { ...x, url: e.target.value } : x)) })} placeholder="https://www.instagram.com/p/…" />
                      <p className={`text-[12px] mt-1 ${sp.url && !kind ? "text-[var(--danger-ink)]" : "text-[var(--muted)]"}`}>
                        {!sp.url ? "Facebook, Instagram or TikTok post link" : kind ? `${kind === "tiktok" ? "TikTok" : kind[0].toUpperCase() + kind.slice(1)} post` : "That isn't a Facebook, Instagram or TikTok post link"}
                      </p>
                    </div>
                    <Input value={sp.caption} onChange={(e) => update({ socialPosts: c.socialPosts.map((x, k) => (k === i ? { ...x, caption: e.target.value } : x)) })} placeholder="Caption (optional)" className="sm:max-w-[260px]" />
                    <button type="button" aria-label="Remove post" onClick={() => update({ socialPosts: c.socialPosts.filter((_, k) => k !== i) })} className="h-11 w-11 shrink-0 rounded-full hover:bg-chip grid place-items-center text-[var(--muted)]"><Trash2 className="h-4 w-4" /></button>
                  </div>
                );
              })}
              {c.socialPosts.length < 30 && <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => update({ socialPosts: [...c.socialPosts, { url: "", caption: "" }] })}><Plus className="h-4 w-4 mr-1" /> Add a post link</Button>}
            </div>
          </section>
        </div>
      )}

      {tab === "stylists" && (
        <section className={card}>
          <h2 className={h2}>Stylists</h2>
          <p className={`${hint} mt-1 mb-4`}>Shown as <strong>Meet our stylists</strong> on the Services page; clicking a stylist opens their profile. When someone books <strong>Personal shopping &amp; styling</strong>, they can choose a stylist, and the request tells you who they picked.</p>
          <div className="flex flex-col gap-4">
            {c.stylists.map((st, i) => {
              const edit = (patch: Partial<Stylist>) => update({ stylists: c.stylists.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
              return (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 rounded-2xl border-[1.5px] border-line p-4">
                  <PhotoSlot label="Photo" aspect="4 / 5" value={st.photo} onChange={(u) => edit({ photo: u })} />
                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Name<Input value={st.name} onChange={(e) => edit({ name: e.target.value })} /></label>
                      <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Title<Input value={st.title} onChange={(e) => edit({ title: e.target.value })} placeholder="e.g. Senior Stylist" /></label>
                    </div>
                    <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Specialties<Input value={st.specialties} onChange={(e) => edit({ specialties: e.target.value })} placeholder="e.g. Workwear · Evening looks · Menswear" /></label>
                    <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Bio
                      <textarea value={st.bio} onChange={(e) => edit({ bio: e.target.value })} rows={4} maxLength={1500} className="rounded-xl border-[1.5px] border-line bg-surface px-3 py-2 text-[16px] text-ink focus:outline-none focus:border-accent" />
                    </label>
                    <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Instagram link (optional)<Input value={st.instagram} onChange={(e) => edit({ instagram: e.target.value })} placeholder="https://www.instagram.com/…" /></label>
                    <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => update({ stylists: c.stylists.filter((_, k) => k !== i) })}><Trash2 className="h-4 w-4 mr-1" /> Remove stylist</Button>
                  </div>
                </div>
              );
            })}
            {c.stylists.length < 20 && <Button type="button" variant="outline" className="self-start" onClick={() => update({ stylists: [...c.stylists, { name: "", title: "", photo: "", bio: "", specialties: "", instagram: "" }] })}><Plus className="h-4 w-4 mr-1" /> Add a stylist</Button>}
          </div>
        </section>
      )}

      {tab === "testimonials" && (
        <div className="flex flex-col gap-5">
          <section className={card}>
            <h2 className={h2}>Google reviews</h2>
            {googleReady ? (
              <p className={`${hint} mt-1`}>
                <span className="text-[var(--ok-ink)] font-semibold">On.</span> The Testimonials page and the home page badge show your live Google rating, review count and Google&apos;s 5 featured reviews, refreshed every few hours, with a link to read them all on Google.
              </p>
            ) : (
              <p className={`${hint} mt-1`}>
                <strong>Not connected yet.</strong> Once a Google Places API key is added (see the Admin Guide), your live rating, review count and Google&apos;s 5 featured reviews appear automatically. Until then the badge uses the numbers on the Home page tab.
              </p>
            )}
            <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)] mt-3 max-w-md">Google Place ID (optional — found automatically from your store name and address)
              <Input value={c.googlePlaceId} onChange={(e) => update({ googlePlaceId: e.target.value })} placeholder="e.g. ChIJ…" />
            </label>
          </section>
          <section className={card}>
            <h2 className={h2}>Yelp</h2>
            <p className={`${hint} mt-1 mb-4`}>Shown beside Google on the Testimonials page, with a <strong>Read on Yelp</strong> button. Update the numbers now and then (Yelp&apos;s automatic connection is a paid Yelp service). Leave the rating blank to hide it. To show a favourite Yelp review, add it below with “Yelp” as where it came from.</p>
            <div className="grid grid-cols-2 sm:grid-cols-[140px_160px_1fr] gap-3">
              <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Rating<Input value={c.yelp.rating} onChange={(e) => update({ yelp: { ...c.yelp, rating: e.target.value } })} placeholder="4.8" /></label>
              <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Number of reviews<Input value={c.yelp.reviewCount} onChange={(e) => update({ yelp: { ...c.yelp, reviewCount: e.target.value } })} placeholder="11" /></label>
              <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)] col-span-2 sm:col-span-1">Link to your Yelp page<Input value={c.yelp.url} onChange={(e) => update({ yelp: { ...c.yelp, url: e.target.value } })} placeholder="https://www.yelp.com/biz/…" /></label>
            </div>
          </section>
          <section className={card}>
            <h2 className={h2}>Testimonials you add</h2>
            <p className={`${hint} mt-1 mb-4`}>Kind words from emails, Facebook, cards or in person — shown on the Testimonials page under “From our clients”. You can also copy in a favourite Google review.</p>
            <div className="flex flex-col gap-4">
              {c.testimonials.map((t, i) => {
                const edit = (patch: Partial<Testimonial>) => update({ testimonials: c.testimonials.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="flex flex-col gap-2 rounded-2xl border-[1.5px] border-line p-4">
                    <textarea value={t.text} onChange={(e) => edit({ text: e.target.value })} rows={3} maxLength={1500} placeholder="What they said" className="rounded-xl border-[1.5px] border-line bg-surface px-3 py-2 text-[16px] text-ink focus:outline-none focus:border-accent" />
                    <div className="grid grid-cols-2 sm:grid-cols-[1fr_150px_120px_160px_44px] gap-2 items-center">
                      <Input value={t.name} onChange={(e) => edit({ name: e.target.value })} placeholder="Name (e.g. Tanya R.)" aria-label="Name" />
                      <select value={t.source} onChange={(e) => edit({ source: e.target.value })} aria-label="Where it came from" className="h-11 rounded-xl border-[1.5px] border-line bg-surface px-3 text-[16px] text-ink">
                        {TESTIMONIAL_SOURCES.map((x) => <option key={x}>{x}</option>)}
                      </select>
                      <select value={String(t.rating)} onChange={(e) => edit({ rating: Number(e.target.value) })} aria-label="Stars" className="h-11 rounded-xl border-[1.5px] border-line bg-surface px-3 text-[16px] text-ink">
                        <option value="0">No stars</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
                      </select>
                      <Input type="date" value={t.date} onChange={(e) => edit({ date: e.target.value })} aria-label="Date" />
                      <button type="button" aria-label="Remove testimonial" onClick={() => update({ testimonials: c.testimonials.filter((_, k) => k !== i) })} className="h-11 w-11 rounded-full hover:bg-chip grid place-items-center text-[var(--muted)]"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                );
              })}
              <Button type="button" variant="outline" className="self-start" onClick={() => update({ testimonials: [...c.testimonials, { name: "", text: "", rating: 5, date: "", source: "Google" }] })}><Plus className="h-4 w-4 mr-1" /> Add a testimonial</Button>
            </div>
          </section>
        </div>
      )}

      {tab === "gallery" && <GalleryTab />}
      {tab === "visitors" && <VisitorsTab />}
      {tab === "requests" && <RequestsTab onCount={(n) => setCounts((x) => ({ ...x, newRequests: n }))} />}

      {contentTab && canEdit && (
        <div className="fixed bottom-[112px] left-1/2 -translate-x-1/2 z-30 max-[767px]:bottom-[84px]">
          <div className="flex items-center gap-3 bg-surface border-[1.5px] border-line rounded-full pl-5 pr-2 py-2 shadow-[0_8px_24px_rgba(60,40,20,.14)]">
            <span className="text-[14px] text-[var(--muted)] whitespace-nowrap">
              {error ? <span className="text-[var(--danger-ink)]">{error}</span> : saved ? <span className="inline-flex items-center gap-1 text-[var(--ok-ink)]"><CheckCircle2 className="h-4 w-4" /> Saved — live on the website</span> : dirty ? "Unsaved changes" : "All changes saved"}
            </span>
            <Button onClick={save} disabled={saving || !dirty}>{saving ? "Saving…" : "Save changes"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function MediaField({ kind, accept, icon, label, value, onChange, preview }: { kind: "audio" | "pdf" | "video"; accept: string; icon: React.ReactNode; label: string; value: string; onChange: (u: string) => void; preview: (u: string) => React.ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true); setErr("");
    try { onChange(await upload(f, kind)); } catch (e: any) { setErr(e.message); }
    setBusy(false);
    if (input.current) input.current.value = "";
  };
  return (
    <div className="flex flex-col gap-3">
      {value && preview(value)}
      <div className="flex gap-2 flex-wrap">
        <Button type="button" variant="outline" onClick={() => input.current?.click()} disabled={busy}>{icon}<span className="ml-2">{busy ? "Uploading…" : value ? "Replace" : label}</span></Button>
        {value && <Button type="button" variant="outline" onClick={() => onChange("")}>Remove</Button>}
      </div>
      <input ref={input} type="file" accept={accept} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {err && <p className="text-[14px] text-[var(--danger-ink)]">{err}</p>}
    </div>
  );
}

function GalleryTab() {
  const [posts, setPosts] = useState<GalleryPost[] | null>(null);
  const [form, setForm] = useState({ title: "", description: "", eventDate: "", mediaUrl: "", mediaType: "IMAGE" as "IMAGE" | "VIDEO" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const load = () => fetch("/api/site/gallery").then((r) => r.json()).then((d) => setPosts(d.posts || []));
  useEffect(() => { load(); }, []);

  const pick = async (f?: File) => {
    if (!f) return;
    const isVideo = f.type.startsWith("video/");
    setBusy(true); setErr("");
    try { setForm((x) => ({ ...x, mediaUrl: "", mediaType: isVideo ? "VIDEO" : "IMAGE" })); const url = await upload(f, isVideo ? "video" : "image"); setForm((x) => ({ ...x, mediaUrl: url, mediaType: isVideo ? "VIDEO" : "IMAGE" })); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
    if (input.current) input.current.value = "";
  };
  const add = async () => {
    setBusy(true); setErr("");
    const res = await fetch("/api/site/gallery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(d.error || "Couldn't add it"); return; }
    setForm({ title: "", description: "", eventDate: "", mediaUrl: "", mediaType: "IMAGE" });
    load();
  };
  const setStatus = async (id: string, status: string) => { await fetch(`/api/site/gallery/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); load(); };
  const remove = async (p: GalleryPost) => { if (!confirm(`Remove “${p.title}” from the gallery?`)) return; await fetch(`/api/site/gallery/${p.id}`, { method: "DELETE" }); load(); };

  return (
    <div className="flex flex-col gap-5">
      <section className={card}>
        <h2 className={h2}>Add to the gallery</h2>
        <p className={`${hint} mt-1 mb-4`}>Photos or flyers (JPEG/PNG, up to 25 MB) or short videos (MP4/MOV, up to 100 MB) from events, fashion shows and makeovers. It goes live as soon as you add it.</p>
        <div className="grid grid-cols-1 sm:grid-cols-[260px_1fr] gap-5">
          <div className="relative rounded-2xl overflow-hidden border-[1.5px] border-dashed border-line bg-chip aspect-square">
            {form.mediaUrl ? (
              <>
                {form.mediaType === "VIDEO" ? <video src={form.mediaUrl} controls className="absolute inset-0 w-full h-full object-cover bg-black" /> : <img src={form.mediaUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />}
                <button type="button" onClick={() => setForm((x) => ({ ...x, mediaUrl: "", mediaType: "IMAGE" }))} aria-label="Remove this photo or video"
                  className="absolute top-2 right-2 h-9 w-9 rounded-full bg-black/60 text-white grid place-items-center hover:bg-black/80"><X className="h-4.5 w-4.5" /></button>
              </>
            ) : (
              <button type="button" onClick={() => input.current?.click()} className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[var(--muted)] hover:text-ink">
                <span className="flex gap-2"><ImagePlus className="h-7 w-7" /><Film className="h-7 w-7" /></span>
                <span className="text-[14px] font-semibold">{busy ? "Uploading…" : "Upload a photo or video"}</span>
              </button>
            )}
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          </div>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Title<Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Spring Fashion Show 2026" /></label>
            <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Description (optional)
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} maxLength={1000} className="rounded-xl border-[1.5px] border-line bg-surface px-3 py-2 text-[16px] text-ink focus:outline-none focus:border-accent" />
            </label>
            <label className="flex flex-col gap-1 text-[14px] text-[var(--muted)]">Date (optional)<Input type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} className="max-w-[200px]" /></label>
            <div className="flex gap-2 flex-wrap">
              <Button type="button" onClick={add} disabled={busy || !form.mediaUrl || !form.title.trim()}>{busy ? "Working…" : "Add to gallery"}</Button>
              {form.mediaUrl && <Button type="button" variant="outline" onClick={() => input.current?.click()} disabled={busy}>Choose a different file</Button>}
              {form.mediaUrl && <Button type="button" variant="outline" onClick={() => setForm((x) => ({ ...x, mediaUrl: "", mediaType: "IMAGE" }))} disabled={busy}>Remove</Button>}
            </div>
            {err && <p className="text-[14px] text-[var(--danger-ink)]">{err}</p>}
          </div>
        </div>
      </section>

      <section className={card}>
        <h2 className={h2}>On the gallery ({posts?.filter((p) => p.status === "PUBLISHED").length ?? 0})</h2>
        {!posts ? <p className={hint}>Loading…</p> : posts.length === 0 ? <p className={`${hint} mt-2`}>Nothing yet — add your first photo above.</p> : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-4">
            {posts.map((p) => (
              <div key={p.id} className={`rounded-2xl border-[1.5px] border-line overflow-hidden ${p.status !== "PUBLISHED" ? "opacity-60" : ""}`}>
                <div className="aspect-square bg-chip relative">
                  {p.mediaType === "VIDEO" ? <video src={`${p.mediaUrl}#t=0.5`} muted playsInline preload="metadata" className="absolute inset-0 w-full h-full object-cover" /> : <img src={p.mediaUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />}
                  {p.status === "PENDING" && <span className="absolute top-2 left-2 bg-accent text-[var(--accent-ink)] text-[12px] font-bold rounded-full px-2 py-0.5">Needs approval</span>}
                  {p.status === "HIDDEN" && <span className="absolute top-2 left-2 bg-ink text-[var(--panel-ink)] text-[12px] font-bold rounded-full px-2 py-0.5">Hidden</span>}
                </div>
                <div className="p-3">
                  <p className="text-[15px] font-semibold text-ink truncate">{p.title}</p>
                  {p.eventDate && <p className="text-[13px] text-[var(--muted)]">{new Date(p.eventDate).toLocaleDateString("en-US", { timeZone: "UTC" })}</p>}
                  <div className="flex gap-1 mt-2">
                    {p.status === "PUBLISHED" ? (
                      <button type="button" onClick={() => setStatus(p.id, "HIDDEN")} className="h-9 px-3 rounded-full hover:bg-chip text-[13px] font-semibold inline-flex items-center gap-1"><EyeOff className="h-4 w-4" /> Hide</button>
                    ) : (
                      <button type="button" onClick={() => setStatus(p.id, "PUBLISHED")} className="h-9 px-3 rounded-full hover:bg-chip text-[13px] font-semibold inline-flex items-center gap-1"><Eye className="h-4 w-4" /> {p.status === "PENDING" ? "Approve" : "Show"}</button>
                    )}
                    <button type="button" onClick={() => remove(p)} aria-label={`Delete ${p.title}`} className="h-9 w-9 rounded-full hover:bg-chip grid place-items-center text-[var(--danger-ink)] ml-auto"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function RequestsTab({ onCount }: { onCount: (n: number) => void }) {
  const [list, setList] = useState<SiteRequest[] | null>(null);
  const [show, setShow] = useState<"NEW" | "DONE">("NEW");
  const [smsReady, setSmsReady] = useState(false);
  const [storeName, setStoreName] = useState("Classic Consigns by KYS");
  const load = () => fetch("/api/site/requests").then((r) => r.json()).then((d) => { setList(d.requests || []); setSmsReady(!!d.smsReady); onCount((d.requests || []).filter((r: SiteRequest) => r.status === "NEW").length); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetch("/api/store").then((r) => (r.ok ? r.json() : null)).then((d) => { if (d?.name) setStoreName(d.name); }).catch(() => {}); }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);
  const mark = async (id: string, status: "NEW" | "DONE") => { await fetch(`/api/site/requests/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); load(); };
  const rows = (list || []).filter((r) => r.status === show);

  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className={h2}>Website requests</h2>
        <div className="inline-flex rounded-full bg-chip p-1">
          {(["NEW", "DONE"] as const).map((s) => (
            <button key={s} onClick={() => setShow(s)} className={`h-9 px-4 rounded-full text-[14px] font-semibold ${show === s ? "bg-ink text-[var(--panel-ink)]" : "text-[var(--muted)]"}`}>{s === "NEW" ? "To answer" : "Handled"}</button>
          ))}
        </div>
      </div>
      <p className={`${hint} mt-1 mb-4`}>Bookings from the Services page and “hold this item” requests from item pages. Each one is also emailed to you. Press <b>Reply</b> to answer by email (or text) right from here.</p>
      {!list ? <p className={hint}>Loading…</p> : rows.length === 0 ? <p className={hint}>{show === "NEW" ? "No new requests." : "Nothing handled yet."}</p> : (
        <div className="flex flex-col divide-y divide-[var(--line-soft)]">
          {rows.map((r) => (
            <div key={r.id} className="py-4 flex gap-4 flex-wrap items-start">
              <div className="flex-1 min-w-[240px]">
                <p className="text-[13px] font-bold uppercase tracking-wide text-accent">{r.kind === "HOLD" ? "Hold request" : r.service}{r.stylist ? ` · with ${r.stylist}` : ""}</p>
                <p className="text-[17px] font-semibold text-ink">{r.firstName} {r.lastName}{r.kind === "HOLD" && r.itemTitle ? <span className="font-normal"> · {r.itemId ? <a href={`/item/${r.itemId}`} target="_blank" rel="noopener noreferrer" className="underline">{r.itemTitle}</a> : r.itemTitle}</span> : null}</p>
                {(r.date || r.time) && <p className="text-[15px] text-ink">Requested: {r.date ? new Date(r.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }) : ""}{r.time ? ` at ${r.time}` : ""}</p>}
                <p className="text-[15px] text-ink">
                  {r.email && <a href={`mailto:${r.email}`} className="underline">{r.email}</a>}
                  {r.email && r.phone ? " · " : ""}
                  {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="underline">{r.phone}</a>}
                </p>
                <p className="text-[13px] text-[var(--muted)]">Wants updates by {[r.notifyEmail && "email", r.notifyText && "text"].filter(Boolean).join(" & ") || "—"} · sent {new Date(r.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</p>
                {r.note && <p className="text-[15px] text-ink mt-1 whitespace-pre-line bg-chip rounded-xl px-3 py-2">{r.note}</p>}
                <RequestReply r={r} replies={r.replies || []} smsReady={smsReady} storeName={storeName} onSent={load} />
              </div>
              {r.status === "NEW" ? (
                <Button size="sm" onClick={() => mark(r.id, "DONE")}><CheckCircle2 className="h-4 w-4 mr-1" /> Mark handled</Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => mark(r.id, "NEW")}><RotateCcw className="h-4 w-4 mr-1" /> Reopen</Button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
