import { describe, expect, it } from "vitest";
import { canvasScale, clampToRef, toRef, toScreen } from "./canvasScale";

describe("canvasScale", () => {
  it("is 1 when the canvas matches the reference width", () => {
    expect(canvasScale(880, 880)).toBe(1);
  });

  it("shrinks proportionally on a phone-width canvas", () => {
    expect(canvasScale(880, 343)).toBeCloseTo(343 / 880);
  });

  it("never returns 0 or negative for degenerate widths", () => {
    expect(canvasScale(880, 0)).toBeGreaterThan(0);
    expect(canvasScale(880, -50)).toBeGreaterThan(0);
  });
});

describe("toScreen / toRef", () => {
  it("converts reference coordinates to screen pixels", () => {
    const s = canvasScale(880, 440);
    expect(toScreen(700, s)).toBeCloseTo(350);
  });

  it("round-trips screen -> ref -> screen", () => {
    const s = canvasScale(880, 343);
    expect(toScreen(toRef(120, s), s)).toBeCloseTo(120);
  });
});

describe("clampToRef", () => {
  it("keeps in-bounds coordinates untouched", () => {
    expect(clampToRef(400, 300, { refW: 880, refH: 620, margin: 40 })).toEqual({
      x: 400,
      y: 300,
    });
  });

  it("pulls legacy off-canvas coordinates back inside the reference box", () => {
    const { x, y } = clampToRef(2000, -50, { refW: 880, refH: 620, margin: 40 });
    expect(x).toBeLessThanOrEqual(880 - 40);
    expect(x).toBeGreaterThanOrEqual(40);
    expect(y).toBeGreaterThanOrEqual(40);
    expect(y).toBeLessThanOrEqual(620 - 40);
  });
});
