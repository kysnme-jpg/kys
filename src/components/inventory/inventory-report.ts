import { printHtml } from "@/lib/print-frame";

// Inventory → Print report: a printable list of the items shown (or ticked), with
// photo, item, brand, style type (the item's section, e.g. "Women's Sweaters"),
// size, consignor, price, SKU and date added. Optionally grouped by style type.

export type ReportItem = {
  title: string; sku: string; brand?: string | null; size?: string | null; price: number; status: string;
  createdAt: string; photoUrls: string[]; category?: { name: string } | null;
  consignor?: { firstName: string; lastName: string } | null;
};
export type ReportOptions = { photos: boolean; groupByStyle: boolean; heading: string; filters: string };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const NO_STYLE = "No style type";

/** A small copy of the photo, so a long report prints quickly. */
const thumb = (url: string) => (url.startsWith("/api/photos/") ? `${url}${url.includes("?") ? "&" : "?"}w=160` : url);

function rowsHtml(items: ReportItem[], photos: boolean): string {
  return items.map((i) => `
    <tr>
      ${photos ? `<td class="ph">${i.photoUrls[0] ? `<img src="${esc(thumb(i.photoUrls[0]))}" alt="">` : `<span class="none">No photo</span>`}</td>` : ""}
      <td><div class="t">${esc(i.title)}</div><div class="sku">${esc(i.sku)}</div></td>
      <td>${esc(i.brand || "—")}</td>
      <td>${esc(i.category?.name || "—")}</td>
      <td>${esc(i.size || "—")}</td>
      <td>${i.consignor ? esc(`${i.consignor.firstName} ${i.consignor.lastName}`.trim()) : "Store-owned"}</td>
      <td class="num">${money(i.price)}</td>
      <td class="d">${new Date(i.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
    </tr>`).join("");
}

export function printInventoryReport(items: ReportItem[], o: ReportOptions) {
  const head = `<tr>${o.photos ? "<th>Photo</th>" : ""}<th>Item / SKU</th><th>Brand</th><th>Style type</th><th>Size</th><th>Consignor</th><th class="num">Price</th><th>Added</th></tr>`;
  const total = items.reduce((s, i) => s + i.price, 0);
  let body: string;
  if (o.groupByStyle) {
    const groups = new Map<string, ReportItem[]>();
    for (const i of items) {
      const k = i.category?.name || NO_STYLE;
      groups.set(k, [...(groups.get(k) || []), i]);
    }
    const names = [...groups.keys()].sort((a, b) => (a === NO_STYLE ? 1 : b === NO_STYLE ? -1 : a.localeCompare(b)));
    body = names.map((k) => {
      const g = groups.get(k)!;
      return `<h2>${esc(k)} <span>${g.length} item${g.length === 1 ? "" : "s"} · ${money(g.reduce((s, i) => s + i.price, 0))}</span></h2>
        <table><thead>${head}</thead><tbody>${rowsHtml(g, o.photos)}</tbody></table>`;
    }).join("");
    body = `<table class="sum"><thead><tr><th>Style type</th><th class="num">Items</th><th class="num">Value</th></tr></thead><tbody>${names
      .map((k) => { const g = groups.get(k)!; return `<tr><td>${esc(k)}</td><td class="num">${g.length}</td><td class="num">${money(g.reduce((s, i) => s + i.price, 0))}</td></tr>`; }).join("")}</tbody></table>` + body;
  } else {
    body = `<table><thead>${head}</thead><tbody>${rowsHtml(items, o.photos)}</tbody></table>`;
  }

  printHtml(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(o.heading)}</title><style>
    @page { size: letter landscape; margin: 0.45in; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #222; margin: 0; font-size: 10.5pt; }
    h1 { font-size: 17pt; margin: 0; }
    .meta { color: #555; margin: 3pt 0 12pt; font-size: 9.5pt; }
    h2 { font-size: 12.5pt; margin: 16pt 0 5pt; break-after: avoid; }
    h2 span { font-weight: normal; color: #666; font-size: 9.5pt; margin-left: 6pt; }
    table { width: 100%; border-collapse: collapse; }
    thead { display: table-header-group; }
    th { text-align: left; font-size: 8.5pt; text-transform: uppercase; letter-spacing: .04em; color: #555; border-bottom: 1.5px solid #333; padding: 4pt 5pt; }
    td { border-bottom: 1px solid #ddd; padding: 4pt 5pt; vertical-align: middle; }
    tr { break-inside: avoid; }
    .num { text-align: right; white-space: nowrap; }
    .d { white-space: nowrap; color: #555; }
    .t { font-weight: bold; }
    .sku { font-family: monospace; font-size: 8.5pt; color: #666; }
    .ph { width: 0.85in; }
    .ph img { width: 0.75in; height: 0.75in; object-fit: cover; border: 1px solid #ddd; display: block; }
    .none { font-size: 8pt; color: #999; }
    .sum { width: auto; min-width: 3.6in; margin-bottom: 6pt; }
    .sum td, .sum th { padding: 3pt 10pt 3pt 0; }
  </style></head><body>
    <h1>${esc(o.heading)}</h1>
    <p class="meta">${esc(o.filters)} · ${items.length} item${items.length === 1 ? "" : "s"} · total ${money(total)} · printed ${new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</p>
    ${body}
  </body></html>`);
}
