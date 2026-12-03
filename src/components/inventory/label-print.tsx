"use client";

import { Button } from "@/components/ui/button";
import { Printer, Tag } from "lucide-react";
import JsBarcode from "jsbarcode";
import { KYS_LOGO_DATA_URI } from "./kys-logo";
import { loadTagSettings, PER_SHEET, type TagSheetSettings } from "./tag-sheet";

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

export function printLabel(item: LabelData) {
  const win = window.open("", "_blank", "width=400,height=300");
  if (!win) return;

  const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(item.price);
  const code = (item.barcode && item.barcode.trim()) || item.sku;
  const svg = barcodeSvg(code);

  win.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Label: ${item.sku}</title>
      <style>
        @page { size: 2in 1in; margin: 0; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          width: 2in; height: 1in;
          font-family: Arial, Helvetica, sans-serif;
          padding: 4pt;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .title { font-size: 8pt; font-weight: bold; line-height: 1.2; }
        .meta { font-size: 7pt; color: #444; }
        .bottom { display: flex; justify-content: space-between; align-items: flex-end; }
        .price { font-size: 16pt; font-weight: bold; }
        .sku { font-size: 6pt; color: #666; font-family: monospace; }
        .barcode { text-align: center; }
        .barcode svg { width: 100%; height: 30px; }
        .code-text { font-size: 6pt; font-family: monospace; text-align: center; letter-spacing: 1px; }
      </style>
    </head>
    <body>
      <div>
        <div class="title">${item.title.slice(0, 40)}</div>
        <div class="meta">
          ${[item.brand, item.size, item.condition].filter(Boolean).join(" · ")}
        </div>
      </div>
      <div class="barcode">${svg}</div>
      <div class="code-text">${code}</div>
      <div class="bottom">
        <div>
          <div class="price">${price}</div>
        </div>
      </div>
      <script>
        window.onload = function() {
          window.print();
          window.close();
        };
      </script>
    </body>
    </html>
  `);
  win.document.close();
}

// Print many labels at once — one 2"x1" label per page.
export function printLabels(items: LabelData[]) {
  if (!items.length) return;
  if (items.length === 1) { printLabel(items[0]); return; }

  const win = window.open("", "_blank", "width=420,height=640");
  if (!win) return;

  const pages = items.map((item) => {
    const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(item.price);
    const code = (item.barcode && item.barcode.trim()) || item.sku;
    const svg = barcodeSvg(code);
    return `
      <div class="label">
        <div>
          <div class="title">${item.title.slice(0, 40)}</div>
          <div class="meta">${[item.brand, item.size, item.condition].filter(Boolean).join(" · ")}</div>
        </div>
        <div class="barcode">${svg}</div>
        <div class="code-text">${code}</div>
        <div class="bottom"><div class="price">${price}</div></div>
      </div>`;
  }).join("");

  win.document.write(`
    <!DOCTYPE html><html><head><title>Labels (${items.length})</title><style>
      @page { size: 2in 1in; margin: 0; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: Arial, Helvetica, sans-serif; }
      .label { width: 2in; height: 1in; padding: 4pt; display: flex; flex-direction: column;
        justify-content: space-between; page-break-after: always; overflow: hidden; }
      .title { font-size: 8pt; font-weight: bold; line-height: 1.2; }
      .meta { font-size: 7pt; color: #444; }
      .barcode { text-align: center; } .barcode svg { width: 100%; height: 30px; }
      .code-text { font-size: 6pt; font-family: monospace; text-align: center; letter-spacing: 1px; }
      .bottom { display: flex; justify-content: space-between; align-items: flex-end; }
      .price { font-size: 16pt; font-weight: bold; }
    </style></head><body>${pages}
    <script>window.onload=function(){window.print();window.close();};</script>
    </body></html>`);
  win.document.close();
}

// ─── Branded KYS hang tag (2" x 2") ──────────────────────────────────────────

// Shared CSS for the KYS tag.
const KYS_TAG_CSS = `
  .kys-tag { width: 2in; height: 2in; padding: 0.1in; display: flex; flex-direction: column;
    font-family: Georgia, 'Times New Roman', serif; overflow: hidden; }
  .kt-logo { text-align: center; flex: 0 0 auto; }
  .kt-logo img { height: 0.6in; max-width: 1.65in; object-fit: contain; }
  .kt-desc { text-align: center; font-size: 7pt; font-style: italic; color: #333; line-height: 1.15;
    margin-top: 1pt; max-height: 0.3in; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2;
    -webkit-box-orient: vertical; }
  .kt-fields { flex: 1 1 auto; display: flex; flex-direction: column; justify-content: center; gap: 0.06in; font-size: 9pt; padding: 0 2pt; }
  .kt-sz { text-align: right; }
  .kt-pc { display: flex; justify-content: space-between; align-items: baseline; gap: 4pt; }
  .kt-price { font-weight: bold; font-size: 12pt; white-space: nowrap; }
  .kt-cons { font-size: 8pt; text-align: right; overflow: hidden; text-overflow: ellipsis; }
  .kt-v { border-bottom: 1px solid #000; padding: 0 3pt; min-width: 0.55in; display: inline-block; text-align: center; }
  .kt-priceline { min-width: 0.7in; }
  .kt-barcode { text-align: center; flex: 0 0 auto; }
  .kt-barcode svg { width: 92%; height: 0.34in; }
  .kt-code { text-align: center; font-family: monospace; font-size: 6pt; letter-spacing: 1px; }
  /* Pre-punched tags: keep the top clear for the string hole. */
  .kys-tag.hole { padding-top: 0.34in; }
  .kys-tag.hole .kt-logo img { height: 0.44in; }
  .kys-tag.hole .kt-fields { gap: 0.04in; }
  .kys-tag.hole .kt-barcode svg { height: 0.3in; }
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

const jsonForScript = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

function tagHtml(item: LabelData, opts: KysTagOptions, hole: boolean): string {
  return `<div class="kys-tag${hole ? " hole" : ""}">${kysTagInner(item, opts)}</div>`;
}

// Tag-sheet window: screen shows the sheet(s) with a toolbar; print shows only tags.
const SHEET_CSS = `
  @page { size: letter; margin: 0; }
  html, body { margin: 0; padding: 0; }
  * { box-sizing: border-box; }
  body { background: #e9e4dd; font-family: Arial, Helvetica, sans-serif; }
  .bar { position: sticky; top: 0; z-index: 5; background: #2b211a; color: #f6f0e6; padding: 10px 16px; display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; font-size: 14px; }
  .bar select, .bar button { font: inherit; height: 36px; border-radius: 18px; border: 0; padding: 0 14px; }
  .bar button { background: #b4532a; color: #fff; font-weight: bold; cursor: pointer; }
  .bar .hint { color: #d8cbbb; font-size: 12.5px; }
  .sheet { position: relative; width: 8.5in; height: 11in; margin: 0.3in auto; background: #fff; box-shadow: 0 2px 12px rgba(0,0,0,.18); overflow: hidden; }
  .slot { position: absolute; width: 2in; height: 2in; outline: 1px dashed #d6ccc0; }
  .slot .n { position: absolute; right: 4px; bottom: 2px; font-size: 10px; color: #b8ab9b; }
  .placed { position: absolute; }
  @media print {
    body { background: #fff; }
    .bar { display: none; }
    .sheet { margin: 0; box-shadow: none; break-after: page; page-break-after: always; }
    .sheet:last-child { break-after: auto; page-break-after: auto; }
    .slot { outline: none; } .slot .n { display: none; }
  }
`;

// Popup script: lays tags out from a chosen start spot. Mirrors slotPosition().
const SHEET_SCRIPT = `
  function place(start) {
    var root = document.getElementById("sheets"); root.innerHTML = "";
    var total = TAGS.length + (start - 1), pages = Math.max(1, Math.ceil(total / 12));
    for (var p = 0; p < pages; p++) {
      var sheet = document.createElement("div"); sheet.className = "sheet";
      for (var k = 0; k < 12; k++) {
        var c = k % 3, r = Math.floor(k / 3), slot = document.createElement("div");
        slot.className = "slot";
        slot.style.left = (S.left + c * (2 + S.gapX) + S.nudgeX) + "in";
        slot.style.top = (S.top + r * (2 + S.gapY) + S.nudgeY) + "in";
        slot.innerHTML = '<span class="n">' + (k + 1) + '</span>';
        var idx = p * 12 + k - (start - 1);
        if (idx >= 0 && idx < TAGS.length) {
          var t = document.createElement("div"); t.className = "placed"; t.innerHTML = TAGS[idx]; slot.appendChild(t);
          t.style.left = "0"; t.style.top = "0";
        }
        sheet.appendChild(slot);
      }
      root.appendChild(sheet);
    }
    var info = document.getElementById("info");
    if (info) info.textContent = TAGS.length + " tag" + (TAGS.length === 1 ? "" : "s") + " on " + pages + " sheet" + (pages === 1 ? "" : "s");
  }
  var sel = document.getElementById("start");
  if (sel) sel.onchange = function () { place(parseInt(sel.value, 10) || 1); };
  document.getElementById("print").onclick = function () { window.print(); };
  place(1);
`;

function openTagSheetWindow(title: string, tags: string[], s: TagSheetSettings, opts: { chooseStart: boolean; note?: string }) {
  const win = window.open("", "_blank", "width=980,height=900");
  if (!win) return;
  const startOptions = Array.from({ length: PER_SHEET }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join("");
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${SHEET_CSS}${KYS_TAG_CSS}</style></head><body>
    <div class="bar">
      <strong>${esc(title)}</strong>
      ${opts.chooseStart ? `<label>Start at spot <select id="start">${startOptions}</select></label>` : ""}
      <span id="info"></span>
      <button id="print" type="button">Print</button>
      <span class="hint">${opts.note || "In the print window: Paper <b>Letter</b> · Margins <b>None</b> · Scale <b>100% / Actual size</b> · Paper type <b>Cardstock</b>. Spots count left to right, top to bottom."}</span>
    </div>
    <div id="sheets"></div>
    <script>var S = ${jsonForScript(s)}; var TAGS = ${jsonForScript(tags)};${SHEET_SCRIPT}</script>
  </body></html>`);
  win.document.close();
}

function printSingleTagPages(items: LabelData[], opts: KysTagOptions) {
  const win = window.open("", "_blank", "width=360,height=420");
  if (!win) return;
  const pages = items.map((item) => `<div class="kys-tag" style="break-after: page; page-break-after: always">${kysTagInner(item, opts)}</div>`).join("");
  win.document.write(`
    <!DOCTYPE html><html><head><title>${items.length === 1 ? `Tag: ${esc(items[0].sku)}` : `KYS Tags (${items.length})`}</title><style>
      @page { size: 2in 2in; margin: 0; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: Georgia, serif; }
      ${KYS_TAG_CSS}
    </style></head><body>${pages}
      <script>window.onload=function(){setTimeout(function(){window.print();window.close();},200);};</script>
    </body></html>`);
  win.document.close();
}

function printPlainGrid(items: LabelData[], opts: KysTagOptions, hole: boolean) {
  const tags = items.map((item) => tagHtml(item, opts, hole)).join("");
  const win = window.open("", "_blank", "width=800,height=900");
  if (!win) return;
  win.document.write(`
    <!DOCTYPE html><html><head><title>KYS Tags (${items.length})</title><style>
      @page { size: letter; margin: 0.3in; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: Georgia, serif; }
      .sheet { display: flex; flex-wrap: wrap; gap: 0.12in; }
      .kys-tag { border: 1px dashed #c9c9c9; }
      ${KYS_TAG_CSS}
    </style></head><body>
      <div class="sheet">${tags}</div>
      <script>window.onload=function(){setTimeout(function(){window.print();window.close();},300);};</script>
    </body></html>`);
  win.document.close();
}

// Print one KYS tag — on the tag sheet (pick the spot), or on its own page.
export function printKysTag(item: LabelData, opts: KysTagOptions = {}) {
  printKysTags([item], opts);
}

// Print many KYS tags using this computer's tag layout.
export function printKysTags(items: LabelData[], opts: KysTagOptions = {}) {
  if (!items.length) return;
  const s = loadTagSettings();
  if (s.sheet === "single") return printSingleTagPages(items, opts);
  if (s.sheet === "plain") return printPlainGrid(items, opts, s.holeSpace);
  const title = items.length === 1 ? `Tag: ${items[0].sku}` : `KYS Tags (${items.length})`;
  openTagSheetWindow(title, items.map((item) => tagHtml(item, opts, s.holeSpace)), s, { chooseStart: true });
}

// A plain-paper test page: outlines where every tag will print, with a cross at
// each centre and a circle where the string hole should be. Hold it against a
// tag sheet in front of a window to check the alignment.
export function printTagAlignmentTest(settings?: TagSheetSettings) {
  const s = settings ?? loadTagSettings();
  const box = `<div style="position:absolute;inset:0;border:1px solid #000">
      <div style="position:absolute;left:50%;top:0.2in;width:0.19in;height:0.19in;margin-left:-0.095in;margin-top:-0.095in;border:1px solid #b4532a;border-radius:50%"></div>
      <div style="position:absolute;left:50%;top:0.75in;height:0.5in;border-left:1px solid #999"></div>
      <div style="position:absolute;top:50%;left:0.75in;width:0.5in;border-top:1px solid #999"></div>
      <div style="position:absolute;left:0;right:0;bottom:0.35in;text-align:center;font:10px Arial;color:#444">2&quot; × 2&quot; — circle = hole</div>
    </div>`;
  openTagSheetWindow("Tag alignment test", Array.from({ length: PER_SHEET }, () => `<div style="position:relative;width:2in;height:2in">${box}</div>`), s, {
    chooseStart: false,
    note: "Print on <b>plain paper</b> (Letter · Margins None · Scale 100%), lay it on top of a tag sheet and hold both up to a window. The squares should sit exactly on the tags. Off a little? Settings → Tag printing → Nudge.",
  });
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
