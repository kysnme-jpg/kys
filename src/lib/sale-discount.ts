import { calcConsignorCredit } from "@/lib/utils";

// A register discount on the whole sale is shared by the items in it, in
// proportion to their prices, and the consignor's split is worked out on what the
// item actually sold for. ($150 item, $75 off, 50% split → $37.50 to the consignor.)
// Loyalty points are the store's reward, so they're not shared.

/** Split `discount` across lines by price, to the cent, adding up exactly. */
export function shareDiscount(prices: number[], discount: number): number[] {
  const subtotal = prices.reduce((s, p) => s + p, 0);
  const cents = Math.round(Math.max(0, Math.min(discount, subtotal)) * 100);
  if (!cents || subtotal <= 0) return prices.map(() => 0);
  const exact = prices.map((p) => (p / subtotal) * cents);
  const shares = exact.map(Math.floor);
  let left = cents - shares.reduce((s, c) => s + c, 0);
  // Hand the leftover cents to the lines with the biggest remainders.
  const order = exact.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) { if (left <= 0) break; shares[i]++; left--; }
  return shares.map((c) => c / 100);
}

/** What the consignor earns on one sale line after its share of the discount. */
export function lineCredit(price: number, discount: number, split: number): number {
  return calcConsignorCredit(Math.max(0, price - (discount || 0)), split);
}
