"use client";

import { formatCurrency } from "@/lib/utils";
import { payoutEstimate, type EstimateItem } from "@/lib/payout-estimate";

/**
 * The Payout tab — on the staff consignor page and in the consignor portal.
 * "If everything in the store sells at today's price, you'd receive …".
 */
export function PayoutEstimate({ items, split, balance, audience }: { items: EstimateItem[]; split: number; balance: number; audience: "staff" | "consignor" }) {
  const e = payoutEstimate(items, split);
  const you = audience === "consignor";
  const owed = Math.max(0, balance);
  const tiles: [string, string, string?][] = [
    [you ? "Earned, not yet paid" : "Balance owed now", formatCurrency(owed), "From items already sold"],
    [`${e.count} item${e.count === 1 ? "" : "s"} in the store`, formatCurrency(e.totalNet), `${you ? "Your" : "Their"} share if they all sell at today's prices`],
    ["Estimated total payout", formatCurrency(owed + e.totalNet), "Balance + items in the store"],
  ];

  return (
    <section className="space-y-4" aria-label="Payout estimate">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {tiles.map(([label, value, note], i) => (
          <div key={label} className={`rounded-2xl border-[1.5px] p-4 ${i === 2 ? "border-accent bg-surface" : "border-line bg-surface"}`}>
            <p className="text-[12.5px] font-semibold uppercase tracking-wide text-[var(--muted)]">{label}</p>
            <p className={`mt-1 text-[26px] font-bold tabular-nums ${i === 2 ? "text-accent" : "text-ink"}`}>{value}</p>
            {note && <p className="text-[12px] text-[var(--muted)] mt-0.5">{note}</p>}
          </div>
        ))}
      </div>

      <p className="text-[13px] text-[var(--muted)] leading-relaxed">
        Worked out at {you ? "your" : "their"} {split}% split on each item&apos;s <b>current</b> price, less any charges still to come off (dry cleaning,
        alterations…). If an item is marked down, this updates straight away{e.markedDown ? ` — ${e.markedDown} item${e.markedDown === 1 ? " is" : "s are"} marked down now` : ""}.
        A discount at the register is shared too, so the final amount can be a little lower. Nothing is owed until an item sells.
      </p>

      {e.count === 0 ? (
        <p className="py-6 text-center text-[var(--muted)]">No items in the store right now.</p>
      ) : (
        <div className="rounded-2xl border-[1.5px] border-line bg-surface overflow-x-auto">
          <table className="w-full text-[14px]">
            <thead>
              <tr className="text-left text-[12px] uppercase tracking-wide text-[var(--muted)] border-b border-line">
                <th className="px-4 py-2.5 font-semibold">Item</th>
                <th className="px-3 py-2.5 font-semibold text-right">Price</th>
                <th className="hidden sm:table-cell px-3 py-2.5 font-semibold text-right">{split}% share</th>
                <th className="hidden sm:table-cell px-3 py-2.5 font-semibold text-right">Charges</th>
                <th className="px-4 py-2.5 font-semibold text-right">{you ? "You get" : "They get"}</th>
              </tr>
            </thead>
            <tbody>
              {e.lines.map((l) => (
                <tr key={l.id} className="border-b border-line-soft last:border-0">
                  <td className="px-4 py-2.5">
                    <span className="text-ink font-medium">{l.title}</span>
                    <span className="block text-[12px] text-[var(--muted)]">{[l.brand, l.size ? `Size ${l.size}` : null].filter(Boolean).join(" · ")}</span>
                    <span className="sm:hidden block text-[12px] text-[var(--muted)]">{split}% share {formatCurrency(l.share)}{l.charges ? ` · charges −${formatCurrency(l.charges)}` : ""}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">
                    {l.wasPrice != null && <span className="block text-[12px] text-[var(--muted)] line-through"><span className="sr-only">was </span>{formatCurrency(l.wasPrice)}</span>}
                    <span className={l.wasPrice != null ? "text-accent font-semibold" : ""}>{formatCurrency(l.price)}</span>
                    {l.wasPrice != null && <span className="block text-[11px] font-semibold text-accent">Marked down</span>}
                  </td>
                  <td className="hidden sm:table-cell px-3 py-2.5 text-right tabular-nums">{formatCurrency(l.share)}</td>
                  <td className="hidden sm:table-cell px-3 py-2.5 text-right tabular-nums text-[var(--muted)]">{l.charges ? `−${formatCurrency(l.charges)}` : "—"}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-ink">{formatCurrency(l.net)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-[1.5px] border-line font-semibold">
                <td className="px-4 py-3">Total ({e.count})</td>
                <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(e.totalPrice)}</td>
                <td className="hidden sm:table-cell px-3 py-3 text-right tabular-nums">{formatCurrency(e.totalShare)}</td>
                <td className="hidden sm:table-cell px-3 py-3 text-right tabular-nums text-[var(--muted)]">{e.totalCharges ? `−${formatCurrency(e.totalCharges)}` : "—"}</td>
                <td className="px-4 py-3 text-right tabular-nums text-accent">{formatCurrency(e.totalNet)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
