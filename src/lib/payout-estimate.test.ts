import { describe, it, expect } from "vitest";
import { payoutEstimate } from "./payout-estimate";

describe("payoutEstimate", () => {
  const items = [
    { id: "a", title: "Jacket", status: "ACTIVE", price: 75, originalPrice: 150, splitPercent: 50 },
    { id: "b", title: "Dress", status: "ACTIVE", price: 40, originalPrice: 40, fees: [{ label: "Dry cleaning", amount: 8 }] },
    { id: "c", title: "Sold top", status: "SOLD", price: 30 },
  ];
  const e = payoutEstimate(items, 60);
  it("counts only items still in the store", () => expect(e.count).toBe(2));
  it("uses today's (marked-down) price", () => {
    expect(e.lines[0]).toMatchObject({ price: 75, wasPrice: 150, share: 37.5 });
    expect(e.markedDown).toBe(1);
  });
  it("uses the consignor's split when the item has none, minus charges", () => expect(e.lines[1]).toMatchObject({ share: 24, charges: 8, net: 16, wasPrice: null }));
  it("adds it all up", () => expect(e).toMatchObject({ totalPrice: 115, totalShare: 61.5, totalCharges: 8, totalNet: 53.5 }));
});
