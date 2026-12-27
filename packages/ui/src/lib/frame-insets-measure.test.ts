import { afterEach, describe, expect, it, vi } from "vitest";

import { readFrameInsets } from "./frame-insets";

const rect = (width: number, height: number) =>
  ({
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  }) as DOMRect;

const root = document.documentElement;
const originalInnerWidth = Object.getOwnPropertyDescriptor(window, "innerWidth");
let clientWidth = 600;

const setInsets = (values: Partial<Record<"top" | "start" | "end", string>>) => {
  for (const [side, value] of Object.entries(values)) {
    root.style.setProperty(`--raft-frame-inset-${side}`, value);
  }
};
const fontSize = () => root.style.getPropertyValue("font-size") || "16px";

/** How a probe styled with a given CSS length would measure in a browser. */
const PROBE_PX: Record<string, number> = {
  "calc(2rem)": 32,
  "calc(10px + 1em)": 42,
};

const probeValue = (value: string) => {
  const rem = /^calc\((\d+(?:\.\d+)?)rem\)$/.exec(value)?.[1];
  if (rem) return Number(rem) * (Number.parseFloat(fontSize()) || 16);
  return PROBE_PX[value] ?? 0;
};

function installWindowControlsOverlay(overlay: unknown) {
  Object.defineProperty(navigator, "windowControlsOverlay", {
    configurable: true,
    value: overlay,
  });
}

afterEach(() => {
  for (const side of ["top", "start", "end"]) {
    root.style.removeProperty(`--raft-frame-inset-${side}`);
  }
  root.style.removeProperty("font-size");
  root.removeAttribute("dir");
  document.body.replaceChildren();
  delete (root as unknown as Record<string, unknown>).clientWidth;
  delete (navigator as Navigator & { windowControlsOverlay?: unknown }).windowControlsOverlay;
  if (originalInnerWidth) {
    Object.defineProperty(window, "innerWidth", originalInnerWidth);
  } else {
    delete (window as unknown as Record<string, unknown>).innerWidth;
  }
  vi.restoreAllMocks();
});

describe("readFrameInsets measurement", () => {
  it("measures non-px lengths through its probe and leaves the probe at zero", () => {
    root.style.setProperty("font-size", "16px");
    setInsets({ top: "calc(1rem)", start: "calc(2rem)" });
    const getBoundingClientRect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (!this.hasAttribute("data-raft-frame-inset-probe")) return rect(0, 0);
        return rect(probeValue(this.style.width), probeValue(this.style.height));
      });

    expect(readFrameInsets()).toEqual({ top: 16, right: 0, bottom: 0, left: 32 });
    expect(getBoundingClientRect).toHaveBeenCalled();

    const probe = document.body.querySelector<HTMLElement>("[data-raft-frame-inset-probe]");
    expect(probe).not.toBeNull();
    expect(probe?.getAttribute("aria-hidden")).toBe("true");
    expect(probe?.style.width).toBe("0px");
    expect(probe?.style.height).toBe("0px");
  });

  it("reuses the cached insets until the variables, font or frame change", () => {
    const originalGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
      const style = originalGetComputedStyle(element, pseudo);
      if (element !== root) return style;
      return new Proxy(style, {
        get(target, property) {
          if (property === "fontSize") return fontSize();
          const value = Reflect.get(target, property, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      }) as CSSStyleDeclaration;
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (!this.hasAttribute("data-raft-frame-inset-probe")) return rect(0, 0);
      return rect(probeValue(this.style.width), probeValue(this.style.height));
    });
    setInsets({ top: "calc(1rem)" });
    root.style.setProperty("font-size", "16px");
    expect(window.getComputedStyle(root).fontSize).toBe("16px");
    const first = readFrameInsets();
    expect(readFrameInsets()).toBe(first);

    root.style.setProperty("font-size", "20px");
    expect(window.getComputedStyle(root).fontSize).toBe("20px");
    const resizedFont = readFrameInsets();
    expect(resizedFont).not.toBe(first);
    expect(resizedFont.top).toBe(20);

    Object.defineProperty(root, "clientWidth", {
      configurable: true,
      get: () => clientWidth,
    });
    const beforeFrame = readFrameInsets();
    clientWidth = 900;
    expect(readFrameInsets()).not.toBe(beforeFrame);
    setInsets({ top: "24px" });
    expect(readFrameInsets().top).toBe(24);
  });

  it("takes the direction of a selector or a shadow host", () => {
    setInsets({ start: "10px", end: "20px" });
    const host = document.createElement("div");
    host.setAttribute("dir", "rtl");
    const shadow = host.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    container.id = "frame-container";
    host.append(container);
    document.body.append(host);

    expect(readFrameInsets("#frame-container")).toEqual({
      top: 0,
      right: 10,
      bottom: 0,
      left: 20,
    });
    expect(readFrameInsets(shadow)).toEqual({ top: 0, right: 10, bottom: 0, left: 20 });
  });
});

describe("window controls overlay", () => {
  it("reads the titlebar area variables directly from the overlay", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1_000 });
    installWindowControlsOverlay({
      visible: true,
      getTitlebarAreaRect: () => ({ x: 12, y: 7, width: 200, height: 30 }),
    });
    setInsets({
      top: "env(titlebar-area-y)",
      start: "env(titlebar-area-x)",
      end: "max(0px, calc(100vw - env(titlebar-area-x, 0px) - env(titlebar-area-width, 0px)))",
    });

    expect(readFrameInsets()).toEqual({ top: 7, right: 788, bottom: 0, left: 12 });

    setInsets({ top: "env(titlebar-area-height, 0px)", start: "env(titlebar-area-width)" });
    expect(readFrameInsets()).toEqual({ top: 30, right: 788, bottom: 0, left: 200 });
  });

  it("falls back to the probe when the overlay is hidden or cannot report a rect", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.hasAttribute("data-raft-frame-inset-probe")
        ? rect(probeValue(this.style.width), probeValue(this.style.height))
        : rect(0, 0);
    });
    setInsets({ top: "calc(2rem)" });

    installWindowControlsOverlay({ visible: false });
    expect(readFrameInsets().top).toBe(32);
    installWindowControlsOverlay({ visible: true });
    expect(readFrameInsets().top).toBe(32);

    setInsets({ top: "env(titlebar-area-height)" });
    installWindowControlsOverlay({
      visible: true,
      getTitlebarAreaRect: () => ({ x: 0, y: 0, width: 100, height: 30 }),
    });
    expect(readFrameInsets().top).toBe(30);
  });
});
