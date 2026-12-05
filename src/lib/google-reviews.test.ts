import { describe, it, expect, vi, afterEach } from "vitest";
import { getGoogleReviews, parsePlace } from "./google-reviews";
import { socialPlatform, socialPostUrl } from "./site-content";

const PLACE = {
  rating: 4.9,
  userRatingCount: 128,
  googleMapsUri: "https://maps.google.com/?cid=1",
  reviews: [
    { rating: 5, text: { text: "Beautiful boutique!" }, relativePublishTimeDescription: "a week ago", authorAttribution: { displayName: "Ana B.", photoUri: "https://lh3/a.jpg" } },
    { rating: 4, text: { text: "" }, authorAttribution: { displayName: "Empty" } },
  ],
};

describe("parsePlace", () => {
  it("reads rating, count, link and reviews (skipping empty ones)", () => {
    const r = parsePlace(PLACE);
    expect(r).toMatchObject({ rating: 4.9, count: 128, url: "https://maps.google.com/?cid=1" });
    expect(r.reviews).toHaveLength(1);
    expect(r.reviews[0]).toMatchObject({ author: "Ana B.", rating: 5, text: "Beautiful boutique!", when: "a week ago" });
  });
});

describe("getGoogleReviews", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("does nothing without an API key", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "");
    expect(await getGoogleReviews({ query: "x" })).toBeNull();
  });

  it("finds the place from the store's name, then loads its reviews", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
    const calls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: any) => {
      calls.push(`${init.method} ${url} ${init.headers["X-Goog-FieldMask"]}`);
      const body = url.includes("searchText") ? { places: [{ id: "PLACE123" }] } : PLACE;
      return new Response(JSON.stringify(body), { status: 200 });
    }));
    const r = await getGoogleReviews({ query: "Classic Consigns by KYS, 7214 Harford Road" });
    expect(r?.count).toBe(128);
    expect(calls[0]).toContain("POST https://places.googleapis.com/v1/places:searchText places.id");
    expect(calls[1]).toContain("GET https://places.googleapis.com/v1/places/PLACE123");
  });

  it("returns null when Google says no", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "bad");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403 })));
    expect(await getGoogleReviews({ placeId: "P", query: "x" })).toBeNull();
  });
});

describe("social post links", () => {
  it("recognizes Instagram, TikTok and Facebook posts", () => {
    expect(socialPlatform("https://www.instagram.com/p/ABC123/")).toBe("instagram");
    expect(socialPlatform("https://www.tiktok.com/@kys/video/7300000000000000000")).toBe("tiktok");
    expect(socialPlatform("https://www.facebook.com/classicconsigns/posts/123")).toBe("facebook");
  });
  it("rejects other sites and non-https links", () => {
    expect(socialPostUrl("https://example.com/p/1")).toBe("");
    expect(socialPostUrl("http://www.instagram.com/p/1")).toBe("");
    expect(socialPostUrl("https://evil-instagram.com/p/1")).toBe("");
  });
});
