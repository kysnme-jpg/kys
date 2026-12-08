import { describe, it, expect } from "vitest";
import { sourceOf, deviceOf, isBot, localDay } from "./site-visits";

describe("sourceOf", () => {
  it("names the common places visitors come from", () => {
    expect(sourceOf("www.google.com")).toBe("Google");
    expect(sourceOf("l.facebook.com")).toBe("Facebook");
    expect(sourceOf("m.facebook.com")).toBe("Facebook");
    expect(sourceOf("l.instagram.com")).toBe("Instagram");
    expect(sourceOf("www.tiktok.com")).toBe("TikTok");
    expect(sourceOf("m.yelp.com")).toBe("Yelp");
    expect(sourceOf("duckduckgo.com")).toBe("Other search");
    expect(sourceOf("someblog.net")).toBe("Other websites");
  });
  it("treats no referrer or our own site as Direct", () => {
    expect(sourceOf(null)).toBe("Direct");
    expect(sourceOf("www.classicconsigns.com", null, ["classicconsigns.com"])).toBe("Direct");
  });
  it("prefers a utm_source tag", () => {
    expect(sourceOf(null, "instagram_bio")).toBe("Instagram");
    expect(sourceOf("google.com", "fb")).toBe("Facebook");
  });
});

describe("deviceOf / isBot", () => {
  it("sorts phones, tablets and computers", () => {
    expect(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148")).toBe("Mobile");
    expect(deviceOf("Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36")).toBe("Mobile");
    expect(deviceOf("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)")).toBe("Tablet");
    expect(deviceOf("Mozilla/5.0 (Linux; Android 13; SM-X200) Safari/537.36")).toBe("Tablet");
    expect(deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0")).toBe("Desktop");
  });
  it("skips bots", () => {
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBot("facebookexternalhit/1.1")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0")).toBe(false);
  });
});

describe("localDay", () => {
  it("uses the store's time zone", () => {
    // 2am UTC on Dec 9 is still Dec 8 in Baltimore.
    expect(localDay(new Date("2026-12-09T02:00:00Z"), "America/New_York")).toBe("2026-12-08");
  });
});
