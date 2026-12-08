import { describe, it, expect } from "vitest";
import { canonicalSize, compareSizes } from "./site-shop";

describe("canonicalSize", () => {
  it("tidies hand-typed sizes", () => {
    expect(canonicalSize("3xl")).toBe("3XL");
    expect(canonicalSize(" Xl ")).toBe("XL");
    expect(canonicalSize("s")).toBe("S");
    expect(canonicalSize("Medium")).toBe("M");
    expect(canonicalSize("xxl")).toBe("2XL");
    expect(canonicalSize("one size")).toBe("One size");
    expect(canonicalSize("42r")).toBe("42R");
    expect(canonicalSize("8.5")).toBe("8.5");
  });
});

describe("compareSizes", () => {
  it("orders letters, then numbers, then the rest", () => {
    expect(["XL", "S", "2XL", "M", "10", "8", "42R", "XS", "6.5"].sort(compareSizes)).toEqual(["XS", "S", "M", "XL", "2XL", "6.5", "8", "10", "42R"]);
  });
});
