/**
 * @vitest-environment jsdom
 *
 * The frame insets read as physical px: unset is 0, -start and -end swap in
 * right to left, any other CSS length is measured, and the collision padding
 * only grows where there is an inset. A popup keeps out of them by its
 * collision boundary where it is portaled to the body, not by its padding.
 */
import { afterEach, describe, expect, it, vi, type Mock } from "vitest";
import { nextTick, type ComponentPublicInstance } from "vue";
import type { PopupBoundaryRect } from "./popup-boundary";

import {
  NO_FRAME_INSETS,
  anchorReachesFrameBand,
  elementOf,
  frameCollision,
  frameCollisionBoundary,
  frameCollisionPadding,
  frameInsetsFrom,
  readFrameInsets,
  useFrameInsets,
} from "./frame-insets";

const root = document.documentElement;

afterEach(() => {
  for (const side of ["top", "start", "end"]) {
    root.style.removeProperty(`--raft-frame-inset-${side}`);
  }
  root.removeAttribute("dir");
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function setInsets(values: Partial<Record<"top" | "start" | "end", string>>) {
  for (const [side, value] of Object.entries(values)) {
    root.style.setProperty(`--raft-frame-inset-${side}`, value);
  }
}

function containerInScroller() {
  const scroller = document.createElement("div");
  scroller.style.overflow = "auto";
  const container = document.createElement("div");
  scroller.append(container);
  document.body.append(scroller);
  return container;
}

describe("readFrameInsets", () => {
  it("reads 0 on every side when no shell sets the variables", () => {
    expect(readFrameInsets()).toEqual(NO_FRAME_INSETS);
  });

  it("maps -start to the left and -end to the right in left to right", () => {
    setInsets({ top: "32px", start: "72px", end: "140px" });
    expect(readFrameInsets()).toEqual({ top: 32, right: 140, bottom: 0, left: 72 });
  });

  it("swaps -start and -end with dir=rtl on the document", () => {
    root.setAttribute("dir", "rtl");
    setInsets({ top: "32px", start: "72px", end: "140px" });
    expect(readFrameInsets()).toEqual({ top: 32, right: 72, bottom: 0, left: 140 });
  });

  it("takes the direction from the nearest ancestor of the portal container", () => {
    setInsets({ end: "140px" });
    const rtl = document.createElement("div");
    rtl.setAttribute("dir", "rtl");
    const container = document.createElement("div");
    rtl.append(container);
    document.body.append(rtl);
    expect(readFrameInsets(container)).toMatchObject({ right: 0, left: 140 });
    expect(readFrameInsets({ current: container })).toMatchObject({ right: 0, left: 140 });

    root.setAttribute("dir", "rtl");
    const ltr = document.createElement("div");
    ltr.setAttribute("dir", "ltr");
    document.body.append(ltr);
    expect(readFrameInsets(ltr)).toMatchObject({ right: 140, left: 0 });
  });

  it("leaves the sides without a variable at 0", () => {
    setInsets({ start: "72px" });
    expect(readFrameInsets()).toEqual({ top: 0, right: 0, bottom: 0, left: 72 });
  });
});

describe("frameInsetsFrom", () => {
  it("measures a value that isn't plain px, along the axis it reserves", () => {
    const measure = vi.fn((value: string) => (value === "calc(40px + 8px)" ? 48 : 32));
    const insets = frameInsetsFrom(
      { top: "calc(40px + 8px)", start: " 12px ", end: "2rem" },
      false,
      measure,
    );
    expect(insets).toEqual({ top: 48, right: 32, bottom: 0, left: 12 });
    expect((measure as Mock).mock.calls).toEqual([
      ["calc(40px + 8px)", "block"],
      ["2rem", "inline"],
    ]);
  });

  it("clamps a negative inset to 0 and returns the shared empty insets", () => {
    const measure = vi.fn(() => Number.NaN);
    expect(frameInsetsFrom({ top: "-4px", start: "", end: "nonsense" }, true, measure)).toBe(
      NO_FRAME_INSETS,
    );
  });
});

describe("frameCollisionPadding", () => {
  it("returns the same value when there is no inset", () => {
    const padding = { top: 4, right: 4, bottom: 4, left: 4 };
    expect(frameCollisionPadding(padding, NO_FRAME_INSETS, 8)).toBe(padding);
    expect(frameCollisionPadding(5, NO_FRAME_INSETS, 8)).toBe(5);
  });

  it("keeps the gap from each inset and the padding on the sides without one", () => {
    const insets = { top: 32, right: 140, bottom: 0, left: 0 };
    expect(frameCollisionPadding(5, insets, 8)).toEqual({
      top: 40,
      right: 148,
      bottom: 5,
      left: 5,
    });
    expect(frameCollisionPadding(5, insets, 0)).toEqual({
      top: 32,
      right: 140,
      bottom: 5,
      left: 5,
    });
    expect(frameCollisionPadding(2, { top: 10, right: 0, bottom: 0, left: 0 })).toEqual({
      top: 18,
      right: 2,
      bottom: 2,
      left: 2,
    });
  });

  it("never lowers a padding larger than the inset and its gap", () => {
    const insets = { top: 0, right: 2, bottom: 0, left: 0 };
    expect(frameCollisionPadding({ top: 6, right: 20 }, insets, 8)).toEqual({
      top: 6,
      right: 20,
      bottom: 0,
      left: 0,
    });
  });
});

describe("frameCollision", () => {
  it("bounds the popup by the window inset by the insets, and pads only past them", () => {
    const insets = { top: 40, right: 136, bottom: 0, left: 70 };
    const width = vi.spyOn(root, "clientWidth", "get").mockReturnValue(1280);
    const height = vi.spyOn(root, "clientHeight", "get").mockReturnValue(800);
    const { collisionPadding, collisionBoundary } = frameCollision(5, undefined, insets, 8);
    expect(collisionPadding).toEqual({ top: 8, right: 5, bottom: 5, left: 5 });
    expect(collisionBoundary).toEqual({ x: 73, y: 40, width: 1280 - 212, height: 760 });
    width.mockRestore();
    height.mockRestore();
    expect(frameCollision({ left: 100 }, undefined, insets, 0).collisionPadding).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 100,
    });
  });

  it("reads the boundary's size from the window each time", () => {
    const { collisionBoundary } = frameCollision(
      5,
      undefined,
      { top: 40, right: 0, bottom: 0, left: 0 },
      8,
    );
    const width = vi.spyOn(root, "clientWidth", "get").mockReturnValue(1000);
    expect((collisionBoundary as { width: number }).width).toBe(1000);
    width.mockReturnValue(600);
    expect((collisionBoundary as { width: number }).width).toBe(600);
  });

  it("keeps the padding path with no inset, or with a boundary of the caller's", () => {
    expect(frameCollision(5, undefined, NO_FRAME_INSETS, 8)).toEqual({
      collisionPadding: 5,
      collisionBoundary: undefined,
    });
    const own = document.createElement("div");
    const insets = { top: 32, right: 140, bottom: 0, left: 0 };
    expect(frameCollision(5, own, insets, 8)).toEqual({
      collisionPadding: { top: 40, right: 5, bottom: 5, left: 5 },
      collisionBoundary: own,
    });
  });

  it("keeps the padding path inside a scroller, and for any ref", () => {
    const insets = { top: 40, right: 136, bottom: 0, left: 70 };
    const container = containerInScroller();
    const padded = { top: 48, right: 8, bottom: 8, left: 8 };
    expect(frameCollision(8, undefined, insets, 8, container)).toEqual({
      collisionPadding: padded,
      collisionBoundary: undefined,
    });
    expect(frameCollision(8, undefined, insets, 8, { current: container })).toEqual({
      collisionPadding: padded,
      collisionBoundary: undefined,
    });
    const host = document.createElement("div");
    container.append(host);
    expect(
      frameCollision(8, undefined, insets, 8, host.attachShadow({ mode: "open" }))
        .collisionBoundary,
    ).toBeUndefined();
    for (const ref of [{ current: null }, { current: document.body }]) {
      expect(frameCollision(8, undefined, insets, 8, ref).collisionBoundary).toBeUndefined();
    }
  });

  it("takes the boundary for a popup portaled to the body or the root element", () => {
    const insets = { top: 40, right: 136, bottom: 0, left: 70 };
    for (const container of [undefined, null, document.body, document.documentElement]) {
      expect(frameCollision(8, undefined, insets, 8, container).collisionBoundary).toBeDefined();
    }
  });
});

describe("frameCollisionBoundary", () => {
  const rect = (boundary: ReturnType<typeof frameCollisionBoundary>) =>
    boundary as PopupBoundaryRect;

  it("keeps the top band across the window but applies corners only at the band", () => {
    const insets = { top: 28, right: 138, bottom: 0, left: 95 };
    vi.spyOn(root, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(root, "clientHeight", "get").mockReturnValue(800);

    const outside = rect(frameCollisionBoundary(insets, undefined, undefined, () => false, 8, 8));
    expect(outside).toEqual({
      x: 0,
      y: 28,
      width: 1000,
      height: 772,
    });

    const inside = rect(frameCollisionBoundary(insets, undefined, undefined, () => true, 8, 8));
    expect(inside).toEqual({
      x: 95,
      y: 28,
      width: 1000 - 95 - 138,
      height: 772,
    });

    const ownPadding = rect(
      frameCollisionBoundary(insets, undefined, undefined, () => true, 120, 8),
    );
    expect(ownPadding.x).toBe(0);
    expect(ownPadding.width).toBe(1000 - 26);
  });

  it("reads the corners and top band from each placement's insets", () => {
    vi.spyOn(root, "clientWidth", "get").mockReturnValue(1000);
    let insets = { top: 28, right: 0, bottom: 0, left: 0 };
    const boundary = rect(
      frameCollisionBoundary(
        insets,
        () => insets,
        undefined,
        () => true,
        8,
        8,
      ),
    );
    expect(boundary.x).toBe(0);
    insets = { top: 44, right: 138, bottom: 0, left: 95 };
    expect(boundary.x).toBe(95);
    expect(boundary.y).toBe(44);
    expect(boundary.width).toBe(1000 - 233);
  });
});

describe("anchorReachesFrameBand", () => {
  it("follows the anchor's top edge and stays false without an anchor", () => {
    const anchor = document.createElement("button");
    anchor.getBoundingClientRect = () => ({ top: 10, right: 10, bottom: 20, left: 0 }) as DOMRect;
    document.body.append(anchor);
    const reaches = anchorReachesFrameBand(
      () => null,
      () => anchor,
    );
    expect(reaches(28)).toBe(true);
    anchor.getBoundingClientRect = () => ({ top: 40, right: 10, bottom: 50, left: 0 }) as DOMRect;
    expect(reaches(28)).toBe(false);
    expect(reaches(0)).toBe(false);
    const reachesNothing = anchorReachesFrameBand(
      () => null,
      () => undefined,
    );
    expect(reachesNothing(28)).toBe(false);
    const virtual = {
      getBoundingClientRect: () => ({ top: 20, right: 0, bottom: 20, left: 0 }),
    };
    const reachesVirtual = anchorReachesFrameBand(
      () => null,
      () => virtual,
    );
    expect(reachesVirtual(28)).toBe(true);
  });
});

describe("useFrameInsets", () => {
  it("refreshes when the window resizes", async () => {
    const insets = useFrameInsets();
    expect(insets.value).toEqual(NO_FRAME_INSETS);
    setInsets({ top: "28px", start: "95px", end: "138px" });
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    expect(insets.value).toEqual({ top: 28, right: 138, bottom: 0, left: 95 });
  });
});

describe("elementOf", () => {
  it("unwraps component instances from the same or another window", () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    const foreign = frame.contentDocument!.createElement("div");
    expect(elementOf(foreign)).toBe(foreign);
    expect(elementOf({ $el: foreign } as unknown as ComponentPublicInstance)).toBe(foreign);
    expect(
      elementOf({ $el: document.createTextNode("text") } as unknown as ComponentPublicInstance),
    ).toBeNull();
    expect(elementOf(null)).toBeNull();
  });
});

describe("frameCollision defaults", () => {
  it("uses the default gap and the zero-top-band path for portaled containers", () => {
    const container = document.createElement("div");
    document.body.append(container);
    expect(
      frameCollision(5, undefined, { top: 30, right: 6, bottom: 0, left: 0 }, undefined, container),
    ).toEqual({
      collisionPadding: { top: 38, right: 5, bottom: 5, left: 5 },
      collisionBoundary: undefined,
    });
    expect(
      frameCollision(5, undefined, { top: 0, right: 6, bottom: 0, left: 0 }, undefined, container),
    ).toEqual({ collisionPadding: 5, collisionBoundary: undefined });
  });
});

describe("frameCollisionBoundary defaults", () => {
  it("defaults resolvers and gates corners on the top band", () => {
    vi.spyOn(root, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(root, "clientHeight", "get").mockReturnValue(800);
    const plain = frameCollisionBoundary({ top: 20, right: 10, bottom: 0, left: 0 });
    const plainRect = plain as { x: number; y: number; width: number; height: number };
    expect(plainRect).toEqual({
      x: 0,
      y: 20,
      width: 990,
      height: 780,
    });
    const zeroTop = frameCollisionBoundary({ top: 0, right: 4, bottom: 0, left: 0 });
    expect((zeroTop as { width: number }).width).toBe(996);
    const gated = frameCollisionBoundary(
      { top: 10, right: 5, bottom: 0, left: 5 },
      () => ({ top: 10, right: 5, bottom: 0, left: 5 }),
      undefined,
      () => false,
    );
    const gatedRect = gated as { x: number; y: number; width: number };
    expect({ x: gatedRect.x, y: gatedRect.y, width: gatedRect.width }).toEqual({
      x: 0,
      y: 10,
      width: 1000,
    });
    const doc = {
      documentElement: { clientWidth: 500, clientHeight: 400 },
      defaultView: window,
    } as unknown as Document;
    const withDoc = frameCollisionBoundary(
      { top: 0, right: 20, bottom: 0, left: 12 },
      undefined,
      doc,
      () => true,
      4,
      2,
    );
    const withDocRect = withDoc as { x: number; y: number; width: number; height: number };
    expect(withDocRect).toEqual({
      x: 10,
      y: 0,
      width: 472,
      height: 400,
    });
  });
});

describe("anchorReachesFrameBand defaults", () => {
  it("finds an unnamed tooltip trigger when no anchor function is given", () => {
    const positioner = document.createElement("div");
    positioner.innerHTML =
      '<div data-slot="tooltip-trigger" data-state="open"></div><div data-slot="tooltip-content"></div>';
    document.body.append(positioner);
    expect(anchorReachesFrameBand(() => positioner)(28)).toBe(true);
    expect(anchorReachesFrameBand(() => null)(28)).toBe(false);
  });
});

describe("useFrameInsets change detection", () => {
  it("ignores unchanged insets and picks up each changed side", async () => {
    const insets = useFrameInsets();
    setInsets({ top: "28px", end: "95px" });
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    expect(insets.value).toEqual({ top: 28, right: 95, bottom: 0, left: 0 });

    setInsets({ top: "30px", end: "95px" });
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    expect(insets.value).toEqual({ top: 30, right: 95, bottom: 0, left: 0 });

    setInsets({ top: "30px", end: "100px" });
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    expect(insets.value).toEqual({ top: 30, right: 100, bottom: 0, left: 0 });

    setInsets({ top: "30px", end: "100px", start: "44px" });
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    expect(insets.value).toEqual({ top: 30, right: 100, bottom: 0, left: 44 });
  });
});

describe("readFrameInsets containers", () => {
  it("reads through a null ref container and falls back to the document element", () => {
    setInsets({ top: "12px", start: "3px" });
    expect(readFrameInsets({ current: null })).toEqual({ top: 12, right: 0, bottom: 0, left: 3 });
    const body = vi.spyOn(document, "body", "get").mockReturnValue(null as unknown as HTMLElement);
    expect(readFrameInsets()).toEqual({ top: 12, right: 0, bottom: 0, left: 3 });
    body.mockRestore();
  });
});
