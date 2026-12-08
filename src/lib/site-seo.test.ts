import { describe, it, expect } from "vitest";
import { itemDisplayName, openingHoursSpec, jsonLd } from "./site-seo";

describe("itemDisplayName", () => {
  it("doesn't repeat the brand", () => {
    expect(itemDisplayName("D&G Dolce & Gabbana", "D&G Dolce & Gabbana Snake-Print Top")).toBe("D&G Dolce & Gabbana Snake-Print Top");
    expect(itemDisplayName("Chanel", "Quilted Flap Bag")).toBe("Chanel Quilted Flap Bag");
    expect(itemDisplayName(null, "Silk blouse")).toBe("Silk blouse");
  });
});

describe("openingHoursSpec", () => {
  it("reads the store's hours", () => {
    expect(openingHoursSpec([
      { days: "Wednesday – Saturday", hours: "11 am – 7 pm" },
      { days: "Sunday", hours: "12 pm – 5 pm" },
      { days: "Monday & Tuesday", hours: "Closed · by appointment" },
    ])).toEqual([
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Wednesday", "Thursday", "Friday", "Saturday"], opens: "11:00", closes: "19:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Sunday"], opens: "12:00", closes: "17:00" },
    ]);
  });
});

describe("jsonLd", () => {
  it("can't close the script tag", () => {
    expect(jsonLd({ a: "</script>" })).not.toContain("</script>");
  });
});
