import { describe, expect, it } from "vitest";

import { placeRefusalHint } from "./drag-refusal-hint";

const viewport = { width: 500, height: 500 };
const size = { width: 60, height: 20 };

describe("placeRefusalHint", () => {
  it("offers the chip below and to the right of the pointer", () => {
    expect(placeRefusalHint({ x: 100, y: 100 }, size, null, viewport)).toEqual({
      x: 114,
      y: 116,
    });
  });

  it("flips inside the window near its right and bottom edges", () => {
    expect(placeRefusalHint({ x: 480, y: 490 }, size, null, viewport)).toEqual({
      x: 406,
      y: 454,
    });
  });

  it("keeps the inset as the minimum when the viewport is smaller than the chip", () => {
    expect(
      placeRefusalHint({ x: 0, y: 0 }, { width: 100, height: 100 }, null, {
        width: 90,
        height: 80,
      }),
    ).toEqual({ x: 8, y: 8 });
  });

  it("moves vertically off the lifted copy before it moves sideways", () => {
    const lift = { left: 110, top: 110, right: 200, bottom: 200 };
    expect(placeRefusalHint({ x: 100, y: 100 }, size, lift, viewport)).toEqual({
      x: 114,
      y: 206,
    });
  });

  it("uses the opposite vertical side when the preferred side is clipped", () => {
    const lift = { left: 110, top: 50, right: 200, bottom: 400 };
    expect(placeRefusalHint({ x: 100, y: 40 }, size, lift, { width: 500, height: 100 })).toEqual({
      x: 114,
      y: 24,
    });
  });

  it("falls back to the right side of the lift and then clamps to the window", () => {
    const lift = { left: 80, top: 30, right: 210, bottom: 100 };
    expect(placeRefusalHint({ x: 100, y: 40 }, size, lift, { width: 220, height: 100 })).toEqual({
      x: 114,
      y: 56,
    });
  });

  it("prefers the left side when the chip flipped off the right edge", () => {
    const lift = { left: 100, top: 30, right: 200, bottom: 100 };
    expect(placeRefusalHint({ x: 200, y: 40 }, size, lift, { width: 220, height: 100 })).toEqual({
      x: 26,
      y: 56,
    });
  });
});
