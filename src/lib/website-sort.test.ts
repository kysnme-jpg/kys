import { describe, it, expect } from "vitest";
import { guessWebsiteCategory, WEBSITE_CATEGORY_SLUGS } from "./website-sort";

const g = (title: string, extra: { brand?: string; size?: string; description?: string } = {}) => guessWebsiteCategory({ title, ...extra });

describe("guessWebsiteCategory", () => {
  it("sorts men's tailoring by words, brand and size", () => {
    expect(g("Black Satin Peak Lapel Tuxedo Jacket", { brand: "Pal Zileri" })).toBe("men-suits");
    expect(g("Gray Flecked Two-Button Suit", { brand: "Joseph A Banks" })).toBe("men-suits");
    expect(g("Charcoal Grey Two-Button Blazer", { brand: "Calvin Klein", size: "42R" })).toBe("men-suits");
  });
  it("sorts women's clothing", () => {
    expect(g("Silk Crepe Midi Dress", { brand: "Eileen Fisher", size: "M" })).toBe("women-dresses");
    expect(g("Beaded Evening Gown")).toBe("women-evening-wear");
    expect(g("Knit Two-Piece Skirt Suit", { brand: "St. John" })).toBe("women-suits");
    expect(g("Camel Wool Wrap Coat", { brand: "Max Mara" })).toBe("women-coats-jackets");
    expect(g("Cashmere Cardigan")).toBe("women-sweaters");
    expect(g("Pleated Wool Skirt")).toBe("women-skirts");
    expect(g("Silk Blouse")).toBe("women-tops");
  });
  it("sorts shoes, bags and jewelry", () => {
    expect(g("Leather Knee-High Boots", { brand: "Stuart Weitzman" })).toBe("women-shoes-boots");
    expect(g("Cap-Toe Oxfords", { brand: "Allen Edmonds", size: "10.5" })).toBe("men-shoes-accessories");
    expect(g("Snapshot Crossbody Camera Bag", { brand: "Marc Jacobs" })).toBe("women-accessories");
    expect(g("14K Gold Hoop Earrings")).toBe("women-fine-jewelry");
    expect(g("Statement Beaded Necklace")).toBe("women-accessories");
  });
  it("gives up rather than guessing wildly", () => expect(g("Misc lot")).toBeNull());
  it("only ever returns real website categories", () => {
    for (const t of ["Tuxedo Jacket", "Dress", "Boots", "Ring", "Jeans", "Polo shirt men's"]) {
      const s = g(t);
      if (s) expect(WEBSITE_CATEGORY_SLUGS).toContain(s);
    }
  });
});
