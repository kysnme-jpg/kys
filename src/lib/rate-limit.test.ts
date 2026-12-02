import { describe, it, expect } from "vitest";
import { rateLimit, clientIp } from "./rate-limit";

const req = (h: Record<string, string>) => ({ headers: { get: (n: string) => h[n.toLowerCase()] ?? null } });

describe("rateLimit", () => {
  it("allows up to the limit, then refuses until the window passes", () => {
    const t = 1_000_000;
    expect([1, 2, 3].map(() => rateLimit("k1", 3, 1000, t))).toEqual([true, true, true]);
    expect(rateLimit("k1", 3, 1000, t + 10)).toBe(false);
    expect(rateLimit("k1", 3, 1000, t + 1001)).toBe(true);
  });
});

describe("clientIp", () => {
  it("prefers X-Real-IP", () => expect(clientIp(req({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" }))).toBe("1.2.3.4"));
  it("ignores addresses a visitor typed into X-Forwarded-For", () => expect(clientIp(req({ "x-forwarded-for": "6.6.6.6, 5.5.5.5" }))).toBe("5.5.5.5"));
  it("falls back to unknown", () => expect(clientIp(req({}))).toBe("unknown"));
});
