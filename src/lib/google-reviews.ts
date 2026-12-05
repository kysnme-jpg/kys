// Live Google rating and reviews through the Google Places API (New).
//
// Off unless GOOGLE_PLACES_API_KEY is set. Google returns the overall rating,
// the review count and up to 5 reviews (Google picks the "most relevant"); the
// full list stays on Google, so the website links there too. Results are cached
// for a few hours so page views don't each call Google.

export type GoogleReview = {
  author: string;
  authorPhoto: string | null;
  authorUrl: string | null;
  rating: number;
  text: string;
  when: string; // e.g. "2 weeks ago"
  publishTime: string | null;
};

export type GoogleReviews = {
  rating: number | null;
  count: number | null;
  url: string | null;
  reviews: GoogleReview[];
};

const BASE = () => process.env.GOOGLE_PLACES_BASE || "https://places.googleapis.com";
const REFRESH_SECONDS = 6 * 3600;

export function googleReviewsConfigured(): boolean {
  return !!process.env.GOOGLE_PLACES_API_KEY;
}

async function call(path: string, init: RequestInit & { fieldMask: string }): Promise<any | null> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return null;
  const { fieldMask, headers, ...rest } = init;
  try {
    const res = await fetch(`${BASE()}${path}`, {
      ...rest,
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": fieldMask, ...(headers || {}) },
      next: { revalidate: REFRESH_SECONDS },
      signal: AbortSignal.timeout(8000),
    } as RequestInit);
    if (!res.ok) {
      console.error(`[google-reviews] ${path} → ${res.status}`);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.error("[google-reviews] request failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

/** Find the store's Google Place ID from its name and address. */
export async function findPlaceId(query: string): Promise<string | null> {
  const data = await call("/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ textQuery: query }),
    fieldMask: "places.id",
  });
  return data?.places?.[0]?.id ?? null;
}

export function parsePlace(data: any): GoogleReviews {
  const reviews: GoogleReview[] = Array.isArray(data?.reviews)
    ? data.reviews
        .map((r: any) => ({
          author: String(r?.authorAttribution?.displayName || "Google user"),
          authorPhoto: typeof r?.authorAttribution?.photoUri === "string" ? r.authorAttribution.photoUri : null,
          authorUrl: typeof r?.authorAttribution?.uri === "string" ? r.authorAttribution.uri : null,
          rating: Math.max(0, Math.min(5, Number(r?.rating) || 0)),
          text: String(r?.text?.text || r?.originalText?.text || "").trim(),
          when: String(r?.relativePublishTimeDescription || ""),
          publishTime: typeof r?.publishTime === "string" ? r.publishTime : null,
        }))
        .filter((r: GoogleReview) => r.text)
    : [];
  return {
    rating: typeof data?.rating === "number" ? data.rating : null,
    count: typeof data?.userRatingCount === "number" ? data.userRatingCount : null,
    url: typeof data?.googleMapsUri === "string" ? data.googleMapsUri : null,
    reviews,
  };
}

/** The store's live Google rating and reviews, or null when not set up / unavailable. */
export async function getGoogleReviews(opts: { placeId?: string; query: string }): Promise<GoogleReviews | null> {
  if (!googleReviewsConfigured()) return null;
  const placeId = opts.placeId || (await findPlaceId(opts.query));
  if (!placeId) return null;
  const data = await call(`/v1/places/${encodeURIComponent(placeId)}`, {
    method: "GET",
    fieldMask: "rating,userRatingCount,googleMapsUri,reviews",
  });
  return data ? parsePlace(data) : null;
}
