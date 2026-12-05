"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tag, CheckCircle2, RotateCcw } from "lucide-react";
import { AVERY_SQUARE_2IN, fitsLetter, loadTagSettings, RULER_INCHES, saveTagSettings, scaleFromRuler, type TagSheetSettings, type SheetType } from "./tag-sheet";
import { printKysTags, printTagAlignmentTest } from "./label-print";

const SHEETS: [SheetType, string, string][] = [
  ["avery", "Avery tag sheets — 12 per sheet (95316 / 22806)", "2\" × 2\" pre-cut squares, 3 across × 4 down on letter paper. Each tag lands in its square; you pick which spot to start on."],
  ["plain", "Plain cardstock — cut them yourself", "Tags in a grid with light cut lines."],
  ["single", "One tag per page", "For a printer that feeds single 2\" × 2\" tags."],
];

const SAMPLE = { title: "Sample tag — St. John knit suit", sku: "SAMPLE01", price: 225, size: "10", consignor: "Sample Consignor" };

/** Settings → Tag printing. Saved on this computer, since alignment depends on the printer. */
export function TagPrintSettings() {
  const [s, setS] = useState<TagSheetSettings | null>(null);
  const [saved, setSaved] = useState(false);
  const [measured, setMeasured] = useState("");
  const [rulerMsg, setRulerMsg] = useState("");
  useEffect(() => { setS(loadTagSettings()); }, []);
  if (!s) return null;

  const set = (patch: Partial<TagSheetSettings>) => { const next = { ...s, ...patch }; setS(next); saveTagSettings(next); setSaved(true); };
  const inches = (key: keyof TagSheetSettings, label: string, step = 0.01) => (
    <label className="flex flex-col gap-1 text-[13px] text-[var(--muted)]">{label}
      <Input type="number" step={step} value={String(s[key])} onChange={(e) => set({ [key]: e.target.value === "" ? 0 : Number(e.target.value) } as Partial<TagSheetSettings>)} />
    </label>
  );
  const ok = fitsLetter(s);

  return (
    <Card id="tags">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Tag className="h-5 w-5" /> Tag printing</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-500">How KYS tags print <strong>on this computer</strong> (each computer remembers its own setting, because every printer lines up a little differently).</p>
        <fieldset className="space-y-2">
          <legend className="sr-only">Tag paper</legend>
          {SHEETS.map(([key, label, help]) => (
            <label key={key} className={`flex gap-3 items-start rounded-xl border-[1.5px] px-3 py-2.5 cursor-pointer ${s.sheet === key ? "border-accent bg-chip" : "border-line"}`}>
              <input type="radio" name="tag-sheet" className="mt-1 h-4 w-4" checked={s.sheet === key} onChange={() => set({ sheet: key })} />
              <span><span className="block text-[15px] font-semibold text-ink">{label}</span><span className="block text-[13px] text-[var(--muted)]">{help}</span></span>
            </label>
          ))}
        </fieldset>

        {s.sheet !== "single" && (
          <label className="flex items-center gap-3 text-[15px] text-ink cursor-pointer min-h-11">
            <input type="checkbox" className="h-5 w-5" checked={s.holeSpace} onChange={(e) => set({ holeSpace: e.target.checked })} />
            Leave room at the top for the string hole
          </label>
        )}

        {s.sheet === "avery" && (
          <>
            <div className="rounded-xl bg-chip px-4 py-3 text-[14px] text-ink space-y-1">
              <p className="font-semibold">Line it up once:</p>
              <ol className="list-decimal pl-5 space-y-0.5">
                <li>Click <strong>Print alignment test</strong> and print it on <strong>plain paper</strong> (Margins: None, Scale: 100%).</li>
                <li><strong>Size check:</strong> measure the ruler line at the top with a ruler — it should be exactly {RULER_INCHES} inches. If it isn&apos;t, type what you measured below. (Squares that fit in the middle but sit inward on the left and right mean the printer is shrinking the page — this fixes it.)</li>
                <li>Print the test again, lay it on a tag sheet and hold both up to a window.</li>
                <li>If everything is off by the same small amount, move it with <strong>Nudge</strong> (e.g. 0.05 = about 1/20 inch), then test again.</li>
              </ol>
            </div>
            <div className="rounded-xl border-[1.5px] border-line px-4 py-3 space-y-2">
              <p className="text-[15px] font-semibold text-ink">Printed size</p>
              <p className="text-[13px] text-[var(--muted)]">
                Current correction: <strong className="text-ink">{Math.round(s.scale * 1000) / 10}%</strong>{s.scale === 1 ? " (actual size)" : s.scale > 1 ? " — printing larger to make up for a printer that shrinks the page" : " — printing smaller"}
              </p>
              <div className="flex flex-wrap items-end gap-2">
                <label className="flex flex-col gap-1 text-[13px] text-[var(--muted)]">The {RULER_INCHES}-inch line measured (inches)
                  <Input type="number" step={0.01} min={4} max={8} value={measured} onChange={(e) => { setMeasured(e.target.value); setRulerMsg(""); }} placeholder="e.g. 5.6" className="w-40" />
                </label>
                <Button type="button" onClick={() => {
                  const next = scaleFromRuler(Number(measured), s.scale);
                  if (next == null) { setRulerMsg(`That doesn't look right — measure from the 0 mark to the ${RULER_INCHES} mark, in inches (e.g. 5.6).`); return; }
                  set({ scale: next }); setMeasured("");
                  setRulerMsg(`Size correction set to ${Math.round(next * 1000) / 10}%. Print the test again — the line should now measure ${RULER_INCHES} inches.`);
                }}>Fix the size</Button>
                {s.scale !== 1 && <Button type="button" variant="outline" onClick={() => { set({ scale: 1 }); setRulerMsg("Back to actual size."); }}>Undo size fix</Button>}
              </div>
              {rulerMsg && <p className="text-[13px] text-ink">{rulerMsg}</p>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {inches("nudgeX", "Nudge right (inches, − = left)")}
              {inches("nudgeY", "Nudge down (inches, − = up)")}
            </div>
            <div className="rounded-xl border-[1.5px] border-line px-4 py-3 space-y-3">
              <p className="text-[15px] font-semibold text-ink">Fine-tune one column or row</p>
              <p className="text-[13px] text-[var(--muted)]">If only one column (or row) is off, move just that one. Inches — e.g. <strong>0.1</strong> moves a column right (− = left) or a row down (− = up).</p>
              <div className="grid grid-cols-3 gap-3">
                {["Left column", "Middle column", "Right column"].map((label, i) => (
                  <label key={label} className="flex flex-col gap-1 text-[13px] text-[var(--muted)]">{label}
                    <Input type="number" step={0.01} value={String(s.colAdjust[i] ?? 0)} onChange={(e) => set({ colAdjust: s.colAdjust.map((v, k) => (k === i ? (e.target.value === "" ? 0 : Number(e.target.value)) : v)) })} />
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {["Top row", "2nd row", "3rd row", "Bottom row"].map((label, i) => (
                  <label key={label} className="flex flex-col gap-1 text-[13px] text-[var(--muted)]">{label}
                    <Input type="number" step={0.01} value={String(s.rowAdjust[i] ?? 0)} onChange={(e) => set({ rowAdjust: s.rowAdjust.map((v, k) => (k === i ? (e.target.value === "" ? 0 : Number(e.target.value)) : v)) })} />
                  </label>
                ))}
              </div>
            </div>
            <details className="text-[14px]">
              <summary className="cursor-pointer text-[var(--muted)] min-h-11 flex items-center">Sheet measurements (only change for a different tag sheet)</summary>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
                {inches("top", "Top edge → first row")}
                {inches("left", "Left edge → first column")}
                {inches("gapX", "Gap between columns")}
                {inches("gapY", "Gap between rows")}
              </div>
            </details>
            {!ok && <p className="text-sm text-[var(--danger-ink)]">These measurements run off a letter page — check the numbers.</p>}
          </>
        )}

        <div className="flex flex-wrap gap-2 items-center">
          {s.sheet === "avery" && <Button type="button" variant="outline" onClick={() => printTagAlignmentTest(s)}>Print alignment test</Button>}
          <Button type="button" variant="outline" onClick={() => printKysTags([SAMPLE])}>Print a sample tag</Button>
          {s.sheet === "avery" && (
            <Button type="button" variant="outline" onClick={() => set({ ...AVERY_SQUARE_2IN })}><RotateCcw className="h-4 w-4 mr-1" /> Reset to Avery layout</Button>
          )}
          {saved && <span className="inline-flex items-center gap-1 text-sm text-[var(--ok-ink)]"><CheckCircle2 className="h-4 w-4" /> Saved on this computer</span>}
        </div>
      </CardContent>
    </Card>
  );
}
