import { describe, it, expect } from "vitest";
import { shareDiscount, lineCredit } from "./sale-discount";

describe("shareDiscount", () => {
  it("gives a single item the whole discount", () => expect(shareDiscount([150], 75)).toEqual([75]));
  it("shares by price and adds up to the cent", () => {
    const s = shareDiscount([100, 50, 33.33], 10);
    expect(Math.round(s.reduce((a, b) => a + b, 0) * 100)).toBe(1000);
    expect(s[0]).toBeGreaterThan(s[1]);
  });
  it("never shares more than the sale", () => expect(shareDiscount([20], 50)).toEqual([20]));
  it("no discount → nothing", () => expect(shareDiscount([20, 30], 0)).toEqual([0, 0]));
});

describe("lineCredit", () => {
  it("$150 item, $75 off, 50% split → $37.50", () => expect(lineCredit(150, 75, 50)).toBe(37.5));
  it("no discount → split of the full price", () => expect(lineCredit(150, 0, 50)).toBe(75));
});
