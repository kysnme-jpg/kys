"use client";

import { Button } from "@/components/ui/button";
import { Printer, Tag } from "lucide-react";
import JsBarcode from "jsbarcode";
import { KYS_LOGO_DATA_URI } from "./kys-logo";
import { loadTagSettings, PER_SHEET, RULER_INCHES, slotPosition, type TagSheetSettings } from "./tag-sheet";
import { printHtml } from "@/lib/print-frame";

interface LabelData {
  title: string;
  sku: string;
  price: number;
  size?: string;
  condition?: string;
  brand?: string;
  barcode?: string | null;
  consignor?: string;
  desc?: string; // short description printed on the KYS tag (defaults to title)
}

// Render a real, scannable Code128 barcode as an SVG string.
function barcodeSvg(value: string): string {
  try {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    JsBarcode(el, value, { format: "CODE128", displayValue: false, width: 1.3, height: 32, margin: 0 });
    return new XMLSerializer().serializeToString(el);
  } catch {
    return "";
  }
}

const LABEL_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; }
  .label { width: 2in; height: 1in; padding: 4pt; display: flex; flex-direction: column;
    justify-content: space-between; overflow: hidden; break-after: page; page-break-after: always; }
  .label:last-child { break-after: auto; page-break-after: auto; }
  .title { font-size: 8pt; font-weight: bold; line-height: 1.2; }
  .meta { font-size: 7pt; color: #444; }
  .barcode { text-align: center; } .barcode svg { width: 100%; height: 30px; }
  .code-text { font-size: 6pt; font-family: monospace; text-align: center; letter-spacing: 1px; }
  .bottom { display: flex; justify-content: space-between; align-items: flex-end; }
  .price { font-size: 16pt; font-weight: bold; }
`;

function labelHtml(item: LabelData): string {
  const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(item.price);
  const code = (item.barcode && item.barcode.trim()) || item.sku;
  return `
    <div class="label">
      <div>
        <div class="title">${esc(item.title.slice(0, 40))}</div>
        <div class="meta">${esc([item.brand, item.size, item.condition].filter(Boolean).join(" · "))}</div>
      </div>
      <div class="barcode">${barcodeSvg(code)}</div>
      <div class="code-text">${esc(code)}</div>
      <div class="bottom"><div class="price">${price}</div></div>
    </div>`;
}

// Compact 2" x 1" label(s) — one per page, for a label printer.
export function printLabels(items: LabelData[]) {
  if (!items.length) return;
  printHtml(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Labels (${items.length})</title><style>
    @page { size: 2in 1in; margin: 0; }
    ${LABEL_CSS}
  </style></head><body>${items.map(labelHtml).join("")}</body></html>`);
}

export function printLabel(item: LabelData) {
  printLabels([item]);
}

// ─── Branded KYS hang tag (2" x 2") ──────────────────────────────────────────

// Shared CSS for the KYS tag.
const KYS_TAG_CSS = `
  .kys-tag { width: 2in; height: 2in; padding: 0.1in; display: flex; flex-direction: column;
    font-family: Georgia, 'Times New Roman', serif; overflow: hidden; }
  /* Logo, title, barcode and SKU never shrink; only the middle (size, price,
     consignor) gives way, so a long consignor name can't push the title off. */
  .kt-logo { text-align: center; flex: 0 0 auto; }
  .kt-logo img { height: 0.6in; max-width: 1.65in; object-fit: contain; }
  .kt-desc { flex: 0 0 auto; text-align: center; font-size: 7pt; font-style: italic; color: #333; line-height: 1.15;
    margin-top: 1pt; max-height: 0.3in; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2;
    -webkit-box-orient: vertical; }
  .kt-fields { flex: 1 1 auto; min-height: 0; overflow: hidden; display: flex; flex-direction: column; justify-content: center; gap: 0.06in; font-size: 9pt; padding: 0 2pt; }
  .kt-sz { text-align: right; }
  .kt-pc { display: flex; justify-content: space-between; align-items: baseline; gap: 4pt; }
  .kt-price { font-weight: bold; font-size: 12pt; white-space: nowrap; }
  /* At most two lines for the consignor (long names / web addresses end in "…"). */
  .kt-cons { font-size: 7pt; line-height: 1.15; text-align: right; overflow: hidden; display: -webkit-box;
    -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
  .kt-v { border-bottom: 1px solid #000; padding: 0 3pt; min-width: 0.55in; display: inline-block; text-align: center; }
  .kt-priceline { min-width: 0.7in; }
  .kt-barcode { text-align: center; flex: 0 0 auto; line-height: 0; }
  .kt-barcode svg { width: 92%; height: 0.34in; }
  .kt-code { flex: 0 0 auto; text-align: center; font-family: monospace; font-size: 6pt; line-height: 1.2; letter-spacing: 1px; }
  /* Pre-punched tags: keep the top clear for the string hole. */
  /* Avery 95316: hole centre ≈ 0.3" down, ≈ 0.25" across — content starts below it. */
  .kys-tag.hole { padding-top: 0.47in; padding-bottom: 0.08in; }
  .kys-tag.hole .kt-logo img { height: 0.36in; }
  .kys-tag.hole .kt-desc { font-size: 6.5pt; max-height: 0.21in; }
  .kys-tag.hole .kt-fields { gap: 0.03in; }
  .kys-tag.hole .kt-barcode svg { height: 0.28in; }
`;

interface KysTagOptions { blankPrice?: boolean }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

function kysTagInner(item: LabelData, opts: KysTagOptions = {}): string {
  const code = (item.barcode && item.barcode.trim()) || item.sku;
  const svg = barcodeSvg(code);
  const priceNum = (item.price || 0).toFixed(2);
  // blankPrice → a write-in line (for hand-written prices / markdowns)
  const priceHtml = opts.blankPrice
    ? `$<span class="kt-v kt-priceline">&nbsp;</span>`
    : `$${priceNum}`;
  // Short description = the item's custom tag text, or its title.
  const desc = (item.desc ?? item.title ?? "").trim();
  return `
    <div class="kt-logo"><img src="${KYS_LOGO_DATA_URI}" alt="" /></div>
    ${desc ? `<div class="kt-desc">${esc(desc)}</div>` : ""}
    <div class="kt-fields">
      <div class="kt-sz">Sz <span class="kt-v">${esc(item.size || "")}</span></div>
      <div class="kt-pc">
        <span class="kt-price">${priceHtml}</span>
        <span class="kt-cons">${item.consignor ? `Consignor: ${esc(item.consignor)}` : ""}</span>
      </div>
    </div>
    <div class="kt-barcode">${svg}</div>
    <div class="kt-code">${esc(code)}</div>`;
}

// ─── Printing KYS tags ───────────────────────────────────────────────────────
// Three layouts (Settings → Tag printing, saved on this computer):
//   avery  — Avery 95316/22806 tag sheets: 12 pre-cut 2" squares per letter page,
//            each tag placed exactly in its square (start at any spot 1–12)
//   plain  — a grid on plain cardstock with cut guides
//   single — one 2" × 2" tag per page (tag printers)
// Everything prints from a hidden frame in the page (see print-frame.ts) — no
// pop-up windows, which could freeze the browser.

function tagHtml(item: LabelData, opts: KysTagOptions, hole: boolean): string {
  return `<div class="kys-tag${hole ? " hole" : ""}">${kysTagInner(item, opts)}</div>`;
}

/** A letter-size document with each tag placed in its sheet square. */
function sheetDocument(title: string, tags: string[], s: TagSheetSettings, start: number, extra = ""): string {
  const pages: string[][] = [];
  tags.forEach((html, n) => {
    const pos = slotPosition(s, n, start);
    (pages[pos.page] ||= []).push(`<div class="placed" style="left:${pos.x}in;top:${pos.y}in">${html}</div>`);
  });
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    @page { size: letter; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: #fff; }
    .sheet { position: relative; width: 8.5in; height: 11in; overflow: hidden; break-after: page; page-break-after: always; }
    .sheet:last-child { break-after: auto; page-break-after: auto; }
    .placed { position: absolute; width: 2in; height: 2in; }
    /* Size correction for printers that shrink the page, around the page centre. */
    .page { position: absolute; inset: 0; transform: scale(${s.scale}); transform-origin: 50% 50%; }
    ${KYS_TAG_CSS}
  </style></head><body>${pages.map((p, i) => `<div class="sheet"><div class="page">${i === 0 ? extra : ""}${(p || []).join("")}</div></div>`).join("")}</body></html>`;
}

/**
 * Ask which sheet spot to start on (1–12), so a part-used sheet can be
 * finished. A small in-page dialog: tap the first empty square.
 */
function chooseStartSpot(count: number): Promise<number | null> {
  return new Promise((resolve) => {
    const prev = document.activeElement as HTMLElement | null;
    const overlay = document.createElement("div");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Choose where to start on the tag sheet");
    Object.assign(overlay.style, { position: "fixed", inset: "0", zIndex: "100", background: "rgba(0,0,0,.4)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", fontFamily: "inherit" });
    const box = document.createElement("div");
    Object.assign(box.style, { background: "var(--surface, #fff)", color: "var(--ink, #222)", borderRadius: "24px", padding: "22px", width: "min(380px, 100%)", boxShadow: "0 12px 40px rgba(0,0,0,.25)" });
    const sheets = (start: number) => Math.ceil((count + start - 1) / PER_SHEET);
    box.innerHTML = `
      <p style="font-size:20px;font-weight:600;margin:0">Where does printing start?</p>
      <p style="font-size:14px;margin:6px 0 14px;opacity:.75">Tap the first <b>empty</b> square on your tag sheet. ${count} tag${count === 1 ? "" : "s"} to print.</p>
      <div data-grid style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;background:#f4efe8;border-radius:12px;padding:12px"></div>
      <p data-info style="font-size:13px;margin:10px 0 0;opacity:.75"></p>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
        <button type="button" data-cancel style="height:44px;padding:0 18px;border-radius:22px;border:1.5px solid #d8cfc4;background:transparent;font:inherit;font-weight:600;cursor:pointer;color:inherit">Cancel</button>
        <button type="button" data-print style="height:44px;padding:0 22px;border-radius:22px;border:0;background:#b4532a;color:#fff;font:inherit;font-weight:700;cursor:pointer">Print</button>
      </div>`;
    overlay.appendChild(box);
    const grid = box.querySelector("[data-grid]") as HTMLElement;
    const info = box.querySelector("[data-info]") as HTMLElement;
    let start = 1;
    const paint = () => {
      grid.querySelectorAll("button").forEach((b, i) => {
        const spot = i + 1;
        const filled = spot >= start && spot < start + count;
        b.setAttribute("aria-pressed", String(spot === start));
        Object.assign((b as HTMLElement).style, {
          background: spot === start ? "#b4532a" : filled ? "#e9b99f" : spot < start ? "#d9d2c8" : "#fff",
          color: spot === start ? "#fff" : "#333",
        });
      });
      const n = sheets(start);
      info.textContent = spot1Text(start) + ` · ${n} sheet${n === 1 ? "" : "s"}`;
    };
    const spot1Text = (st: number) => (st === 1 ? "Starting at the top-left square" : `Starting at square ${st} (skipping ${st - 1} used)`);
    for (let i = 1; i <= PER_SHEET; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = String(i);
      b.setAttribute("aria-label", `Start at square ${i}`);
      Object.assign(b.style, { aspectRatio: "1", minHeight: "44px", border: "1px dashed #b9ab9a", borderRadius: "8px", font: "inherit", fontWeight: "600", cursor: "pointer" });
      b.onclick = () => { start = i; paint(); };
      grid.appendChild(b);
    }
    const done = (v: number | null) => { document.removeEventListener("keydown", onKey); overlay.remove(); prev?.focus?.(); resolve(v); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") done(null); };
    (box.querySelector("[data-cancel]") as HTMLElement).onclick = () => done(null);
    (box.querySelector("[data-print]") as HTMLElement).onclick = () => done(start);
    overlay.onclick = (e) => { if (e.target === overlay) done(null); };
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
    paint();
    (box.querySelector("[data-print]") as HTMLElement).focus();
  });
}

function printSingleTagPages(items: LabelData[], opts: KysTagOptions) {
  printHtml(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>KYS Tags (${items.length})</title><style>
    @page { size: 2in 2in; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Georgia, serif; }
    .kys-tag { break-after: page; page-break-after: always; }
    .kys-tag:last-child { break-after: auto; page-break-after: auto; }
    ${KYS_TAG_CSS}
  </style></head><body>${items.map((item) => `<div class="kys-tag">${kysTagInner(item, opts)}</div>`).join("")}</body></html>`);
}

function printPlainGrid(items: LabelData[], opts: KysTagOptions, hole: boolean) {
  printHtml(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>KYS Tags (${items.length})</title><style>
    @page { size: letter; margin: 0.3in; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Georgia, serif; }
    .sheet { display: flex; flex-wrap: wrap; gap: 0.12in; }
    .kys-tag { border: 1px dashed #c9c9c9; }
    ${KYS_TAG_CSS}
  </style></head><body><div class="sheet">${items.map((item) => tagHtml(item, opts, hole)).join("")}</div></body></html>`);
}

// Print one KYS tag — on the tag sheet (pick the spot), or on its own page.
export function printKysTag(item: LabelData, opts: KysTagOptions = {}) {
  return printKysTags([item], opts);
}

// Print many KYS tags using this computer's tag layout.
export async function printKysTags(items: LabelData[], opts: KysTagOptions = {}) {
  if (!items.length) return;
  const s = loadTagSettings();
  if (s.sheet === "single") return printSingleTagPages(items, opts);
  if (s.sheet === "plain") return printPlainGrid(items, opts, s.holeSpace);
  const start = await chooseStartSpot(items.length);
  if (start == null) return;
  const title = items.length === 1 ? `Tag ${items[0].sku}` : `KYS Tags (${items.length})`;
  printHtml(sheetDocument(title, items.map((item) => tagHtml(item, opts, s.holeSpace)), s, start));
}

// A plain-paper test page: outlines where every tag will print, with a cross at
// each centre and a circle where the string hole should be. Hold it against a
// tag sheet in front of a window to check the alignment.
export function printTagAlignmentTest(settings?: TagSheetSettings) {
  const s = settings ?? loadTagSettings();
  const box = `<div style="position:relative;width:2in;height:2in;border:1px solid #000">
      <div style="position:absolute;left:50%;top:0.3in;width:0.25in;height:0.25in;margin-left:-0.125in;margin-top:-0.125in;border:1px solid #b4532a;border-radius:50%"></div>
      <div style="position:absolute;left:50%;top:0.75in;height:0.5in;border-left:1px solid #999"></div>
      <div style="position:absolute;top:50%;left:0.75in;width:0.5in;border-top:1px solid #999"></div>
      <div style="position:absolute;left:0;right:0;bottom:0.35in;text-align:center;font:10px Arial;color:#444">2&quot; × 2&quot; — circle = hole</div>
    </div>`;
  // A ruler across the top margin: it should print exactly RULER_INCHES long.
  // Measuring it tells us how much the printer shrinks or stretches the page.
  const ticks = Array.from({ length: RULER_INCHES + 1 }, (_, i) =>
    `<div style="position:absolute;left:${i}in;top:-0.08in;height:0.16in;border-left:1px solid #000"></div>` +
    `<div style="position:absolute;left:${i}in;top:0.1in;width:0.3in;margin-left:-0.15in;text-align:center;font:9px Arial">${i}</div>`).join("");
  const ruler = `<div style="position:absolute;left:${(8.5 - RULER_INCHES) / 2}in;top:0.3in;width:${RULER_INCHES}in;border-top:1.5px solid #000">${ticks}
      <div style="position:absolute;left:0;right:0;top:-0.27in;text-align:center;font:bold 10px Arial">Measure this line with a ruler — it should be exactly ${RULER_INCHES} inches (0 to ${RULER_INCHES})</div></div>`;
  printHtml(sheetDocument("Tag alignment test", Array.from({ length: PER_SHEET }, () => box), s, 1, ruler));
}

export function PrintKysTagButton({ item, variant = "outline", size = "sm", blankPrice = false, label = "Print KYS Tag" }: PrintLabelButtonProps & { blankPrice?: boolean; label?: string }) {
  return (
    <Button variant={variant} size={size} onClick={() => printKysTag(item, { blankPrice })} type="button">
      <Tag className="h-3.5 w-3.5 mr-1.5" />
      {label}
    </Button>
  );
}

interface PrintLabelButtonProps {
  item: LabelData;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm";
}

export function PrintLabelButton({ item, variant = "outline", size = "sm" }: PrintLabelButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => printLabel(item)}
      type="button"
    >
      <Printer className="h-3.5 w-3.5 mr-1.5" />
      Print Label
    </Button>
  );
}
