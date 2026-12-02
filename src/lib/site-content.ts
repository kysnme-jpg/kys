// The public website's editable content (photos, banner, quotes, hours,
// events, consign lists…). Stored as one JSON document per store
// (SiteContent.data); anything missing falls back to DEFAULT_SITE_CONTENT.

export type Quote = { text: string; by: string };
export type HoursLine = { days: string; hours: string };
export type SiteEvent = { date: string; title: string; time: string; location: string };

export type SiteContent = {
  heroPhotos: string[];
  ticker: string[];
  quotes: Quote[];
  musicUrl: string;
  aboutPhoto: string;
  /** Mirror the About photo (selfies come out reversed). */
  aboutPhotoFlip: boolean;
  givingBackPhoto: string;
  categoryPhotos: { women: string; men: string; accessories: string };
  popup: { enabled: boolean; photo: string; headline: string; offer: string };
  hours: HoursLine[];
  events: SiteEvent[];
  consignTake: string[];
  consignDontTake: string[];
  agreementUrl: string;
  google: { rating: string; reviewCount: string; url: string };
  social: { instagram: string; facebook: string; tiktok: string };
  /** Text new website requests to this number (needs text messages set up). */
  alertPhone: string;
};

export const DEFAULT_SITE_CONTENT: SiteContent = {
  heroPhotos: [],
  ticker: [
    "Free shipping on orders over $100",
    "New arrivals every week",
    "45-day layaway on items over $100",
    "Book a private Sip & Shop party",
  ],
  quotes: [
    { text: "Style is a reflection of your attitude and your personality.", by: "Shawn Ashmore" },
    { text: "Style is the perfection of a point of view.", by: "Richard Wilbur" },
    { text: "Fashion has to reflect who you are, what you feel at the moment, and where you're going.", by: "Pharrell Williams" },
    { text: "Style is joyful if you allow yourself to have joy.", by: "" },
  ],
  musicUrl: "",
  aboutPhoto: "",
  aboutPhotoFlip: false,
  givingBackPhoto: "",
  categoryPhotos: { women: "", men: "", accessories: "" },
  popup: {
    enabled: true,
    photo: "",
    headline: "Be the first to know",
    offer: "First look at new arrivals, sales and private Sip & Shop events.",
  },
  hours: [
    { days: "Wednesday – Saturday", hours: "11 am – 7 pm" },
    { days: "Sunday", hours: "12 pm – 5 pm" },
    { days: "Monday & Tuesday", hours: "Closed · by appointment" },
  ],
  events: [],
  consignTake: [
    "In-season clothing, clean and pressed, on hangers",
    "Name-brand and designer pieces in excellent condition",
    "Handbags, belts, scarves and jewelry",
    "Shoes and boots with little wear",
    "Men's suits, shirts and outerwear",
  ],
  consignDontTake: [
    "Stains, tears, pilling, odors or missing buttons",
    "Out-of-season items",
    "Undergarments or swimwear",
  ],
  agreementUrl: "",
  google: {
    rating: "4.9",
    reviewCount: "128",
    url: "https://www.google.com/search?q=Classic+Consigns+by+KYS+Baltimore+reviews",
  },
  social: { instagram: "", facebook: "", tiktok: "" },
  alertPhone: "",
};

const str = (v: unknown, max = 500): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Only our own uploads or https links may be used as media on the site. */
export function safeMediaUrl(v: unknown): string {
  const s = str(v, 600);
  if (!s) return "";
  if (/^\/api\/photos\/[A-Za-z0-9_\-./]+$/.test(s) && !s.includes("..")) return s;
  if (/^https:\/\/[^\s"'<>]+$/.test(s)) return s;
  return "";
}

/** Only https links (or nothing) for outbound links like social profiles. */
export function safeLink(v: unknown): string {
  const s = str(v, 600);
  return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : "";
}

const strList = (v: unknown, max: number, len = 200): string[] | null =>
  Array.isArray(v) ? v.map((x) => str(x, len)).filter(Boolean).slice(0, max) : null;

/**
 * Merge stored (or submitted) content over the defaults, keeping only known
 * fields of the right type. Used both when reading and before saving.
 */
export function normalizeSiteContent(raw: unknown): SiteContent {
  const d = DEFAULT_SITE_CONTENT;
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, any>) : {});

  const heroPhotos = Array.isArray(r.heroPhotos) ? r.heroPhotos.map(safeMediaUrl).filter(Boolean).slice(0, 6) : d.heroPhotos;
  const quotes = Array.isArray(r.quotes)
    ? r.quotes.map((q: any) => ({ text: str(q?.text, 240), by: str(q?.by, 80) })).filter((q: Quote) => q.text).slice(0, 12)
    : d.quotes;
  const hours = Array.isArray(r.hours)
    ? r.hours.map((h: any) => ({ days: str(h?.days, 60), hours: str(h?.hours, 60) })).filter((h: HoursLine) => h.days).slice(0, 10)
    : d.hours;
  const events = Array.isArray(r.events)
    ? r.events
        .map((e: any) => ({
          date: /^\d{4}-\d{2}-\d{2}$/.test(str(e?.date, 10)) ? str(e?.date, 10) : "",
          title: str(e?.title, 120),
          time: str(e?.time, 60),
          location: str(e?.location, 160),
        }))
        .filter((e: SiteEvent) => e.date && e.title)
        .sort((a: SiteEvent, b: SiteEvent) => a.date.localeCompare(b.date))
        .slice(0, 40)
    : d.events;
  const cp = obj(r.categoryPhotos);
  const pop = obj(r.popup);
  const g = obj(r.google);
  const so = obj(r.social);

  return {
    heroPhotos,
    ticker: strList(r.ticker, 10, 140) ?? d.ticker,
    quotes,
    musicUrl: r.musicUrl !== undefined ? safeMediaUrl(r.musicUrl) : d.musicUrl,
    aboutPhoto: r.aboutPhoto !== undefined ? safeMediaUrl(r.aboutPhoto) : d.aboutPhoto,
    aboutPhotoFlip: r.aboutPhotoFlip === true,
    givingBackPhoto: r.givingBackPhoto !== undefined ? safeMediaUrl(r.givingBackPhoto) : d.givingBackPhoto,
    categoryPhotos: {
      women: safeMediaUrl(cp.women),
      men: safeMediaUrl(cp.men),
      accessories: safeMediaUrl(cp.accessories),
    },
    popup: {
      enabled: typeof pop.enabled === "boolean" ? pop.enabled : d.popup.enabled,
      photo: safeMediaUrl(pop.photo),
      headline: str(pop.headline, 80) || d.popup.headline,
      offer: str(pop.offer, 240) || d.popup.offer,
    },
    hours,
    events,
    consignTake: strList(r.consignTake, 20) ?? d.consignTake,
    consignDontTake: strList(r.consignDontTake, 20) ?? d.consignDontTake,
    agreementUrl: r.agreementUrl !== undefined ? safeMediaUrl(r.agreementUrl) : d.agreementUrl,
    google: {
      rating: str(g.rating, 6) || (g.rating === "" ? "" : d.google.rating),
      reviewCount: str(g.reviewCount, 8) || (g.reviewCount === "" ? "" : d.google.reviewCount),
      url: g.url !== undefined ? safeLink(g.url) : d.google.url,
    },
    social: { instagram: safeLink(so.instagram), facebook: safeLink(so.facebook), tiktok: safeLink(so.tiktok) },
    alertPhone: str(r.alertPhone, 30).replace(/[^\d+()\-. ]/g, ""),
  };
}

/** Upcoming events (today onward), soonest first. */
export function upcomingEvents(events: SiteEvent[], todayKey: string): SiteEvent[] {
  return events.filter((e) => e.date >= todayKey);
}

/** Customers who join the email list on the website get this tag (for email blasts). */
export const WEBSITE_SUBSCRIBER_TAG = "Website sign-up";

// ─── Shop departments ────────────────────────────────────────────────────────

export const WEBSITE_DEPARTMENTS: { name: string; slug: string; children: [string, string][] }[] = [
  {
    name: "Women",
    slug: "women",
    children: [
      ["Women's Suits", "women-suits"], ["Women's Dresses", "women-dresses"], ["Women's Tops", "women-tops"],
      ["Women's Sweaters", "women-sweaters"], ["Women's Skirts", "women-skirts"], ["Women's Pants", "women-pants"],
      ["Women's Evening Wear", "women-evening-wear"], ["Women's Coats & Jackets", "women-coats-jackets"],
      ["Women's Accessories", "women-accessories"], ["Women's Fine Jewelry", "women-fine-jewelry"],
      ["Women's Shoes & Boots", "women-shoes-boots"],
    ],
  },
  {
    name: "Men",
    slug: "men",
    children: [
      ["Men's Suits", "men-suits"], ["Men's Shirts", "men-shirts"], ["Men's Pants", "men-pants"],
      ["Men's Sweaters", "men-sweaters"], ["Men's Coats & Jackets", "men-coats-jackets"],
      ["Men's Shoes & Accessories", "men-shoes-accessories"],
    ],
  },
];

/** The "Shoes & Accessories" collection spans both departments. */
export const ACCESSORIES_SLUGS = ["women-accessories", "women-fine-jewelry", "women-shoes-boots", "men-shoes-accessories"];

/** "Women's Suits" → "Suits" for the website, where the department is already shown. */
export function shortCategoryName(name: string): string {
  return name.replace(/^(Women's|Men's)\s+/i, "");
}
