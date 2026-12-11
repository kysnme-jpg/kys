import { calcConsignorCredit } from "@/lib/utils";

// The consignor's Payout tab (staff page and portal): what they'd receive if
// everything still in the store sold at today's price. Uses the current price, so
// a markdown lowers it straight away; charges still to come off are taken out.

export type EstimateItem = {
  id: string; title: string; brand?: string | null; size?: string | null; status: string;
  price: number; originalPrice?: number | null; splitPercent?: number | null;
  fees?: { label: string; amount: number }[];
};

export type EstimateLine = {
  id: string; title: string; brand?: string | null; size?: string | null;
  price: number; wasPrice: number | null; share: number; charges: number; net: number;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function payoutEstimate(items: EstimateItem[], consignorSplit: number) {
  const lines: EstimateLine[] = items
    .filter((i) => i.status === "ACTIVE")
    .map((i) => {
      const share = calcConsignorCredit(i.price, i.splitPercent ?? consignorSplit);
      const charges = r2((i.fees || []).reduce((s, f) => s + f.amount, 0));
      return {
        id: i.id, title: i.title, brand: i.brand, size: i.size, price: i.price,
        wasPrice: i.originalPrice != null && i.originalPrice > i.price + 0.004 ? i.originalPrice : null,
        share, charges, net: r2(Math.max(0, share - charges)),
      };
    });
  const sum = (k: "price" | "share" | "charges" | "net") => r2(lines.reduce((s, l) => s + l[k], 0));
  return {
    lines,
    count: lines.length,
    markedDown: lines.filter((l) => l.wasPrice != null).length,
    totalPrice: sum("price"),
    totalShare: sum("share"),
    totalCharges: sum("charges"),
    totalNet: sum("net"),
  };
}
