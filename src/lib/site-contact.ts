// Contact helpers for the public website (address, directions, map).

export const STORE_ADDRESS_FALLBACK = "7214 Harford Road, Baltimore, Maryland 21234";

type Addr = { name: string; address: string | null };

/** Google Maps directions to the boutique (opens the Maps app on phones). */
export function directionsUrl(store: Addr): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${store.name}, ${store.address || STORE_ADDRESS_FALLBACK}`)}`;
}

/** A keyless Google Maps embed of the boutique. */
export function mapEmbedUrl(store: Addr): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${store.name}, ${store.address || STORE_ADDRESS_FALLBACK}`)}&output=embed`;
}

/** Google Maps search for the business — opens its Google profile. */
export function googleProfileUrl(store: Addr): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.name}, ${store.address || STORE_ADDRESS_FALLBACK}`)}`;
}

/**
 * Where "Read on Google" goes: the live profile link when Google reviews are
 * connected, else the link typed on the Website page — unless it's a plain
 * Google search (the old default), which is swapped for the Maps profile.
 */
export function googleReviewsLink(store: Addr, typed: string, live?: string | null): string {
  if (live) return live;
  if (typed && !/^https:\/\/(www\.)?google\.[a-z.]+\/search/i.test(typed)) return typed;
  return googleProfileUrl(store);
}
