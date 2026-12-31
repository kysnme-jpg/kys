// The public website's editable content (photos, banner, quotes, hours,
// events, consign lists…). Stored as one JSON document per store
// (SiteContent.data); anything missing falls back to DEFAULT_SITE_CONTENT.

export type Quote = { text: string; by: string };
export type HoursLine = { days: string; hours: string };
export type SiteEvent = { date: string; title: string; time: string; location: string };
export type Sponsor = { name: string; kind: string; logo: string; description: string; url: string };
export type SocialPost = { url: string; caption: string };
export type Stylist = { name: string; title: string; photo: string; bio: string; specialties: string; instagram: string };
export type Testimonial = { name: string; text: string; rating: number; date: string; source: string };
export type ConsignTerm = { label: string; text: string };
/** Suggested rows for the Consign page's terms (staff fill in the details). */
export const CONSIGN_TERM_SUGGESTIONS = ["Your share", "Consignment period", "Price reductions", "Unsold items", "Getting paid"];

export const SPONSOR_KINDS = ["Sponsor", "Marketing partner", "Community partner", "Media"] as const;
export const TESTIMONIAL_SOURCES = ["Google", "Yelp", "Facebook", "Instagram", "In store", "Email"] as const;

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
  /** Shop tiles: show the whole photo (true) or fill the tile and crop the edges (false). */
  categoryFit: { women: boolean; men: boolean; accessories: boolean };
  /** Shop → Luxury: items whose brand (or title) names one of these designers. */
  luxuryBrands: string[];
  /** …plus any item priced at least this much, whatever the brand (0 = off). */
  luxuryMinPrice: number;
  popup: { enabled: boolean; photo: string; headline: string; offer: string };
  hours: HoursLine[];
  /** Parking / getting-here note on the Contact page (e.g. "Free street parking on Harford Road"). */
  parking: string;
  events: SiteEvent[];
  consignTake: string[];
  consignDontTake: string[];
  /** "Terms at a glance" on the Consign page (your share, consignment period, unsold items…). Hidden when empty. */
  consignTerms: ConsignTerm[];
  agreementUrl: string;
  google: { rating: string; reviewCount: string; url: string };
  /** Yelp rating badge (typed in — Yelp's own connection is a paid service). */
  yelp: { rating: string; reviewCount: string; url: string };
  social: { instagram: string; facebook: string; tiktok: string };
  /** Text new website requests to this number (needs text messages set up). */
  alertPhone: string;
  sponsors: Sponsor[];
  /** Links to Facebook / Instagram / TikTok posts, shown on the Sponsorship page. */
  socialPosts: SocialPost[];
  stylists: Stylist[];
  /** Testimonials added by staff (Google reviews can also load automatically). */
  testimonials: Testimonial[];
  /** Google Place ID for live reviews (found automatically from the store name and address when blank). */
  googlePlaceId: string;
};

/** Designer names that make an item show under Shop → Luxury (editable on the Website page). */
export const DEFAULT_LUXURY_BRANDS = [
  "Alexander McQueen", "Armani", "Balenciaga", "Balmain", "Bottega Veneta", "Brunello Cucinelli", "Burberry", "Carolina Herrera",
  "Cartier", "Celine", "Chanel", "Chloé", "Chloe", "Christian Louboutin", "Louboutin", "David Yurman", "Dior", "Dolce & Gabbana",
  "Emilio Pucci", "Ermenegildo Zegna", "Zegna", "Escada", "Fendi", "Ferragamo", "Givenchy", "Goyard", "Gucci", "Hermès", "Hermes",
  "Jimmy Choo", "Judith Leiber", "Lanvin", "Loro Piana", "Louis Vuitton", "Manolo Blahnik", "Max Mara", "Missoni", "Miu Miu",
  "Moschino", "Oscar de la Renta", "Prada", "Roberto Cavalli", "Saint Laurent", "St. John", "St John", "Stella McCartney",
  "Tiffany", "Tom Ford", "Valentino", "Versace",
];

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
  categoryFit: { women: true, men: true, accessories: true },
  luxuryBrands: DEFAULT_LUXURY_BRANDS,
  luxuryMinPrice: 300,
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
  parking: "",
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
  consignTerms: [],
  agreementUrl: "",
  google: {
    rating: "4.9",
    reviewCount: "128",
    url: "",
  },
  yelp: { rating: "4.8", reviewCount: "11", url: "https://www.yelp.com/biz/classic-consigns-by-kys-baltimore" },
  social: { instagram: "", facebook: "", tiktok: "" },
  alertPhone: "",
  sponsors: [],
  socialPosts: [],
  stylists: [],
  testimonials: [],
  googlePlaceId: "",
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

export type SocialPlatform = "instagram" | "facebook" | "tiktok";

/** Which platform a post link belongs to (null if it isn't a supported post link). */
export function socialPlatform(url: string): SocialPlatform | null {
  let host = "";
  try { host = new URL(url).hostname.toLowerCase(); } catch { return null; }
  if (host === "instagram.com" || host.endsWith(".instagram.com")) return "instagram";
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) return "tiktok";
  if (host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.watch") return "facebook";
  return null;
}

/** A Facebook / Instagram / TikTok post link, or "" for anything else. */
export function socialPostUrl(v: unknown): string {
  const s = safeLink(v);
  return s && socialPlatform(s) ? s : "";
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

  const heroPhotos = Array.isArray(r.heroPhotos) ? r.heroPhotos.map(safeMediaUrl).filter(Boolean).slice(0, 8) : d.heroPhotos;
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
  const cf = obj(r.categoryFit);
  const fit = (k: "women" | "men" | "accessories") => (typeof cf[k] === "boolean" ? cf[k] : d.categoryFit[k]);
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
    categoryFit: { women: fit("women"), men: fit("men"), accessories: fit("accessories") },
    luxuryBrands: strList(r.luxuryBrands, 150, 60) ?? d.luxuryBrands,
    luxuryMinPrice: typeof r.luxuryMinPrice === "number" && Number.isFinite(r.luxuryMinPrice) ? Math.max(0, Math.min(100000, Math.round(r.luxuryMinPrice))) : d.luxuryMinPrice,
    popup: {
      enabled: typeof pop.enabled === "boolean" ? pop.enabled : d.popup.enabled,
      photo: safeMediaUrl(pop.photo),
      headline: str(pop.headline, 80) || d.popup.headline,
      offer: str(pop.offer, 240) || d.popup.offer,
    },
    hours,
    parking: str(r.parking, 300),
    events,
    consignTake: strList(r.consignTake, 20) ?? d.consignTake,
    consignDontTake: strList(r.consignDontTake, 20) ?? d.consignDontTake,
    consignTerms: Array.isArray(r.consignTerms)
      ? r.consignTerms.map((t: any) => ({ label: str(t?.label, 60), text: str(t?.text, 400) })).filter((t: ConsignTerm) => t.label && t.text).slice(0, 10)
      : d.consignTerms,
    agreementUrl: r.agreementUrl !== undefined ? safeMediaUrl(r.agreementUrl) : d.agreementUrl,
    google: {
      rating: str(g.rating, 6) || (g.rating === "" ? "" : d.google.rating),
      reviewCount: str(g.reviewCount, 8) || (g.reviewCount === "" ? "" : d.google.reviewCount),
      url: g.url !== undefined ? safeLink(g.url) : d.google.url,
    },
    yelp: (() => {
      const y = obj(r.yelp);
      return {
        rating: str(y.rating, 6) || (y.rating === "" ? "" : d.yelp.rating),
        reviewCount: str(y.reviewCount, 8) || (y.reviewCount === "" ? "" : d.yelp.reviewCount),
        url: y.url !== undefined ? safeLink(y.url) : d.yelp.url,
      };
    })(),
    social: { instagram: safeLink(so.instagram), facebook: safeLink(so.facebook), tiktok: safeLink(so.tiktok) },
    alertPhone: str(r.alertPhone, 30).replace(/[^\d+()\-. ]/g, ""),
    sponsors: Array.isArray(r.sponsors)
      ? r.sponsors
          .map((x: any) => ({
            name: str(x?.name, 100),
            kind: (SPONSOR_KINDS as readonly string[]).includes(x?.kind) ? x.kind : "Sponsor",
            logo: safeMediaUrl(x?.logo),
            description: str(x?.description, 600),
            url: safeLink(x?.url),
          }))
          .filter((x: Sponsor) => x.name)
          .slice(0, 60)
      : d.sponsors,
    socialPosts: Array.isArray(r.socialPosts)
      ? r.socialPosts
          .map((x: any) => ({ url: socialPostUrl(x?.url), caption: str(x?.caption, 200) }))
          .filter((x: SocialPost) => x.url)
          .slice(0, 30)
      : d.socialPosts,
    stylists: Array.isArray(r.stylists)
      ? r.stylists
          .map((x: any) => ({
            name: str(x?.name, 80),
            title: str(x?.title, 80),
            photo: safeMediaUrl(x?.photo),
            bio: str(x?.bio, 1500),
            specialties: str(x?.specialties, 200),
            instagram: safeLink(x?.instagram),
          }))
          .filter((x: Stylist) => x.name)
          .slice(0, 20)
      : d.stylists,
    testimonials: Array.isArray(r.testimonials)
      ? r.testimonials
          .map((x: any) => ({
            name: str(x?.name, 80),
            text: str(x?.text, 1500),
            rating: Math.max(0, Math.min(5, Math.round(Number(x?.rating) || 0))),
            date: /^\d{4}-\d{2}-\d{2}$/.test(str(x?.date, 10)) ? str(x?.date, 10) : "",
            source: (TESTIMONIAL_SOURCES as readonly string[]).includes(x?.source) ? x.source : "In store",
          }))
          .filter((x: Testimonial) => x.text)
          .slice(0, 80)
      : d.testimonials,
    googlePlaceId: str(r.googlePlaceId, 200).replace(/[^A-Za-z0-9_-]/g, ""),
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
      ["Women's Suits & Blazers", "women-suits"], ["Women's Dresses", "women-dresses"], ["Women's Tops", "women-tops"],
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
      ["Men's Suits & Blazers", "men-suits"], ["Men's Shirts", "men-shirts"], ["Men's Pants", "men-pants"],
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
