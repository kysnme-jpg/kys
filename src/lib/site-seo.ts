import type { HoursLine, SiteContent } from "@/lib/site-content";
import { STORE_ADDRESS_FALLBACK } from "@/lib/site-contact";

// Search-engine and social-sharing details for the public website.

/** "D&G Dolce & Gabbana" + "D&G Dolce & Gabbana Snake-Print Top" → just the title (no repeated brand). */
export function itemDisplayName(brand: string | null | undefined, title: string): string {
  const b = (brand || "").trim();
  if (!b || title.toLowerCase().includes(b.toLowerCase())) return title;
  return `${b} ${title}`;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const dayIndex = (word: string) => DAYS.findIndex((d) => d.toLowerCase().startsWith(word.trim().toLowerCase().slice(0, 3)));

function to24(t: string): string | null {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/i.exec(t.trim());
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] || "00";
  const ap = (m[3] || "").toLowerCase().replace(/\./g, "");
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  return h > 23 ? null : `${String(h).padStart(2, "0")}:${min}`;
}

/** "Wednesday – Saturday" / "11 am – 7 pm" → schema.org opening hours (lines it can't read are skipped). */
export function openingHoursSpec(hours: HoursLine[]) {
  const out: { "@type": "OpeningHoursSpecification"; dayOfWeek: string[]; opens: string; closes: string }[] = [];
  for (const h of hours) {
    const times = h.hours.split(/\s*(?:–|—|-|to)\s*/i);
    if (times.length !== 2) continue;
    const opens = to24(times[0]), closes = to24(times[1]);
    if (!opens || !closes) continue;
    const days = new Set<string>();
    for (const part of h.days.split(/\s*(?:,|&|\band\b)\s*/i)) {
      const range = part.split(/\s*(?:–|—|-|to|through)\s*/i);
      const a = dayIndex(range[0] || ""), b = range[1] ? dayIndex(range[1]) : a;
      if (a === -1 || b === -1) continue;
      for (let i = a; ; i = (i + 1) % 7) { days.add(DAYS[i]); if (i === b) break; }
    }
    if (days.size) out.push({ "@type": "OpeningHoursSpecification", dayOfWeek: [...days], opens, closes });
  }
  return out;
}

type Store = { name: string; address: string | null; phone: string | null; email: string | null };

export function localBusinessJsonLd(store: Store, content: SiteContent, base: string) {
  const address = store.address || STORE_ADDRESS_FALLBACK;
  const parts = address.split(",").map((p) => p.trim());
  const zip = /\b(\d{5})(?:-\d{4})?\b/.exec(address)?.[1];
  const state = /\b(MD|Maryland)\b/i.test(address) ? "MD" : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: store.name,
    url: base,
    logo: `${base}/kys-tag-logo.png`,
    image: content.heroPhotos[0] ? new URL(content.heroPhotos[0], base).toString() : `${base}/kys-tag-logo.png`,
    ...(store.phone ? { telephone: store.phone } : {}),
    ...(store.email ? { email: store.email } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: parts[0],
      addressLocality: parts[1] || "Baltimore",
      ...(state ? { addressRegion: state } : {}),
      ...(zip ? { postalCode: zip } : {}),
      addressCountry: "US",
    },
    openingHoursSpecification: openingHoursSpec(content.hours),
    sameAs: [content.social.instagram, content.social.facebook, content.social.tiktok].filter(Boolean),
  };
}

export function productJsonLd(
  item: { id: string; title: string; brand: string | null; description: string | null; price: number; photoUrls: string[]; status: string; condition: string | null },
  storeName: string,
  base: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: itemDisplayName(item.brand, item.title),
    ...(item.description ? { description: item.description.slice(0, 500) } : {}),
    ...(item.photoUrls.length ? { image: item.photoUrls.slice(0, 10).map((u) => new URL(u, base).toString()) } : {}),
    ...(item.brand ? { brand: { "@type": "Brand", name: item.brand } } : {}),
    offers: {
      "@type": "Offer",
      url: `${base}/item/${item.id}`,
      price: item.price.toFixed(2),
      priceCurrency: "USD",
      availability: item.status === "ACTIVE" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      itemCondition: /new/i.test(item.condition || "") && !/like new/i.test(item.condition || "") ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
      seller: { "@type": "Organization", name: storeName },
    },
  };
}

/** JSON for a <script type="application/ld+json"> (safe inside HTML). */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
