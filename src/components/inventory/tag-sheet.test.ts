import { describe, it, expect } from "vitest";
import { AVERY_SQUARE_2IN, fitsLetter, normalizeTagSettings, scaleFromRuler, slotPosition } from "./tag-sheet";

const A = AVERY_SQUARE_2IN;

describe("Avery 2-inch square layout", () => {
  it("fills a letter page exactly (3 across, 4 down)", () => {
    expect(A.left * 2 + 3 * 2 + 2 * A.gapX).toBeCloseTo(8.5);
    expect(A.top * 2 + 4 * 2 + 3 * A.gapY).toBeCloseTo(11);
    expect(fitsLetter(A)).toBe(true);
  });

  it("places tags left to right, top to bottom", () => {
    expect(slotPosition(A, 0)).toEqual({ page: 0, spot: 1, x: 0.625, y: 0.75 });
    expect(slotPosition(A, 1)).toEqual({ page: 0, spot: 2, x: 3.25, y: 0.75 });
    expect(slotPosition(A, 3)).toEqual({ page: 0, spot: 4, x: 0.625, y: 3.25 });
    expect(slotPosition(A, 11)).toEqual({ page: 0, spot: 12, x: 5.875, y: 8.25 });
  });

  it("starts a new sheet after 12", () => {
    expect(slotPosition(A, 12)).toMatchObject({ page: 1, spot: 1 });
  });

  it("can start part-way through a used sheet", () => {
    expect(slotPosition(A, 0, 7)).toMatchObject({ page: 0, spot: 7, x: 0.625, y: 5.75 });
    expect(slotPosition(A, 6, 7)).toMatchObject({ page: 1, spot: 1 });
  });

  it("applies the printer nudge", () => {
    const s = { ...A, nudgeX: 0.05, nudgeY: -0.03 };
    expect(slotPosition(s, 0)).toMatchObject({ x: 0.675, y: 0.72 });
  });
});

describe("normalizeTagSettings", () => {
  it("defaults to the Avery sheet", () => expect(normalizeTagSettings(null)).toEqual(A));
  it("clamps silly numbers and keeps choices", () => {
    const s = normalizeTagSettings({ sheet: "plain", top: 99, nudgeX: "-2", holeSpace: false });
    expect(s).toMatchObject({ sheet: "plain", top: 3, nudgeX: -0.5, holeSpace: false });
  });
  it("flags a layout that runs off the page", () => expect(fitsLetter({ ...A, top: 2.5 })).toBe(false));
});

describe("scaleFromRuler", () => {
  it("corrects a printer that shrinks the page", () => expect(scaleFromRuler(5.58)).toBeCloseTo(1.075, 3));
  it("builds on the correction already in use", () => expect(scaleFromRuler(5.9, 1.05)).toBeCloseTo(1.068, 3));
  it("is 1 when the line is exactly right", () => expect(scaleFromRuler(6)).toBe(1));
  it("refuses impossible measurements", () => {
    expect(scaleFromRuler(0)).toBeNull();
    expect(scaleFromRuler(2)).toBeNull();
  });
});

describe("per-column and per-row fine-tuning", () => {
  const s = { ...A, colAdjust: [0, 0.12, 0.24], rowAdjust: [0, 0, 0, -0.1] };
  it("moves only that column", () => {
    expect(slotPosition(s, 0).x).toBe(0.625);
    expect(slotPosition(s, 1).x).toBe(3.37);
    expect(slotPosition(s, 2).x).toBe(6.115);
  });
  it("moves only that row", () => {
    expect(slotPosition(s, 9).y).toBe(8.15);
    expect(slotPosition(s, 3).y).toBe(3.25);
  });
  it("defaults to no adjustment", () => expect(normalizeTagSettings({}).colAdjust).toEqual([0, 0, 0]));
});
