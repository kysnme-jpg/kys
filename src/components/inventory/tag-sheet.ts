// Where KYS tags land on a printed page. Settings live in this browser
// (localStorage) because alignment depends on the printer attached here.

export type SheetType = "avery" | "plain" | "single";

export type TagSheetSettings = {
  sheet: SheetType;
  /** Distance from the paper's top edge to the first row of tags (inches). */
  top: number;
  /** Distance from the paper's left edge to the first column (inches). */
  left: number;
  /** Space between columns / rows (inches). */
  gapX: number;
  gapY: number;
  /** Printer correction: move everything right / down (inches, may be negative). */
  nudgeX: number;
  nudgeY: number;
  /** Keep the top of the tag clear for the pre-punched string hole. */
  holeSpace: boolean;
  /**
   * Printed-size correction (1 = actual size). Some printers shrink the page a
   * little; 1.07 prints 7% larger, around the page centre, to cancel that out.
   */
  scale: number;
  /** Fine-tune each column (left, middle, right) — inches, + = right. */
  colAdjust: number[];
  /** Fine-tune each row (top … bottom) — inches, + = down. */
  rowAdjust: number[];
};

/** Avery 95316 / 22806: 2" × 2", 3 across × 4 down on US Letter. */
export const AVERY_SQUARE_2IN: TagSheetSettings = {
  sheet: "avery", top: 0.75, left: 0.625, gapX: 0.625, gapY: 0.5, nudgeX: 0, nudgeY: 0, holeSpace: true, scale: 1, colAdjust: [0, 0, 0], rowAdjust: [0, 0, 0, 0],
};

export const TAG_SIZE = 2; // inches
export const COLS = 3;
export const ROWS = 4;
export const PER_SHEET = COLS * ROWS;
const KEY = "kysTag.sheet";

const num = (v: unknown, lo: number, hi: number, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};

export function normalizeTagSettings(raw: unknown): TagSheetSettings {
  const d = AVERY_SQUARE_2IN;
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    sheet: r.sheet === "plain" || r.sheet === "single" || r.sheet === "avery" ? r.sheet : d.sheet,
    top: num(r.top, 0, 3, d.top),
    left: num(r.left, 0, 3, d.left),
    gapX: num(r.gapX, 0, 2, d.gapX),
    gapY: num(r.gapY, 0, 2, d.gapY),
    nudgeX: num(r.nudgeX, -0.5, 0.5, 0),
    nudgeY: num(r.nudgeY, -0.5, 0.5, 0),
    holeSpace: typeof r.holeSpace === "boolean" ? r.holeSpace : d.holeSpace,
    scale: num(r.scale, 0.8, 1.2, 1),
    colAdjust: Array.from({ length: COLS }, (_, i) => num(Array.isArray(r.colAdjust) ? r.colAdjust[i] : 0, -0.5, 0.5, 0)),
    rowAdjust: Array.from({ length: ROWS }, (_, i) => num(Array.isArray(r.rowAdjust) ? r.rowAdjust[i] : 0, -0.5, 0.5, 0)),
  };
}

export function loadTagSettings(): TagSheetSettings {
  try { return normalizeTagSettings(JSON.parse(localStorage.getItem(KEY) || "null")); } catch { return { ...AVERY_SQUARE_2IN }; }
}

export function saveTagSettings(s: TagSheetSettings): void {
  try { localStorage.setItem(KEY, JSON.stringify(normalizeTagSettings(s))); } catch { /* storage blocked: settings just won't persist */ }
}

/** Does this layout fit on a US Letter page? (Catches typos like a 7" margin.) */
export function fitsLetter(s: TagSheetSettings): boolean {
  const w = s.left + COLS * TAG_SIZE + (COLS - 1) * s.gapX + Math.max(0, s.nudgeX);
  const h = s.top + ROWS * TAG_SIZE + (ROWS - 1) * s.gapY + Math.max(0, s.nudgeY);
  return w <= 8.5 + 1e-9 && h <= 11 + 1e-9;
}

/**
 * Page and position (inches from the paper's top-left) of the n-th tag,
 * starting at sheet spot `start` (1–12) so a part-used sheet can be finished.
 */
export function slotPosition(s: TagSheetSettings, n: number, start = 1): { page: number; spot: number; x: number; y: number } {
  const k = n + (Math.min(PER_SHEET, Math.max(1, Math.floor(start))) - 1);
  const page = Math.floor(k / PER_SHEET);
  const spot = k % PER_SHEET;
  const col = spot % COLS;
  const row = Math.floor(spot / COLS);
  return {
    page,
    spot: spot + 1,
    x: round(s.left + col * (TAG_SIZE + s.gapX) + s.nudgeX + (s.colAdjust?.[col] ?? 0)),
    y: round(s.top + row * (TAG_SIZE + s.gapY) + s.nudgeY + (s.rowAdjust?.[row] ?? 0)),
  };
}

const round = (n: number) => Math.round(n * 10000) / 10000;

/** Length of the ruler line on the alignment test page, in inches. */
export const RULER_INCHES = 6;

/**
 * The size correction for a ruler that printed `measured` inches long, given
 * the correction that was in use when it printed.
 */
export function scaleFromRuler(measured: number, currentScale = 1): number | null {
  if (!(measured > 0)) return null;
  const s = (RULER_INCHES / measured) * currentScale;
  return s >= 0.8 && s <= 1.2 ? Math.round(s * 1000) / 1000 : null;
}
