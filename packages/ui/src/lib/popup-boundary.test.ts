import { defineComponent, h, nextTick } from "vue";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  findPopupAnchor,
  isVisualViewportPanned,
  resolvePopupAnchor,
  SheetPopupBoundary,
  sheetPopupBoundary,
  useSheetPopupBoundary,
  visualViewportShift,
  watchVisualViewportPan,
} from "./popup-boundary";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const rect = (top: number, bottom: number) => ({
  top,
  bottom,
  left: 0,
  right: 400,
  width: 400,
  height: bottom - top,
  x: 0,
  y: top,
  toJSON: () => ({}),
});

const fake = (top: number, bottom: number) =>
  ({ getBoundingClientRect: () => rect(top, bottom) }) as unknown as Element;

describe("resolvePopupAnchor", () => {
  it("unwraps refs and getters", () => {
    const element = fake(0, 10);
    expect(resolvePopupAnchor(element)).toBe(element);
    expect(resolvePopupAnchor({ current: element })).toBe(element);
    expect(resolvePopupAnchor(() => element)).toBe(element);
    expect(resolvePopupAnchor(null)).toBeNull();
  });
});

describe("isVisualViewportPanned", () => {
  it("needs a WebKit visual viewport that is offset", () => {
    expect(isVisualViewportPanned(undefined)).toBe(false);
    expect(isVisualViewportPanned(window)).toBe(false);
    vi.stubGlobal("CSS", { supports: () => true });
    const visualViewport = { offsetLeft: 0, offsetTop: 120 };
    const view = { visualViewport } as unknown as Window;
    expect(isVisualViewportPanned(view)).toBe(true);
    visualViewport.offsetTop = 0;
    expect(isVisualViewportPanned(view)).toBe(false);
    vi.unstubAllGlobals();
  });

  it("follows a WebKit pan through its hold frames and cleans up", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    const viewport = Object.assign(new EventTarget(), { offsetLeft: 0, offsetTop: 24 });
    const frames: FrameRequestCallback[] = [];
    let nextFrame = 0;
    const view = {
      visualViewport: viewport,
      requestAnimationFrame: vi.fn((callback: FrameRequestCallback) => {
        frames.push(callback);
        nextFrame += 1;
        return nextFrame;
      }),
      cancelAnimationFrame: vi.fn(),
    } as unknown as Window;
    const states: boolean[] = [];
    const stop = watchVisualViewportPan(view, (panned) => states.push(panned));

    expect(states).toEqual([true]);
    viewport.offsetTop = 0;
    viewport.dispatchEvent(new Event("scroll"));
    expect(states).toEqual([true, true]);
    frames.shift()?.(0);
    expect(states).toEqual([true, true]);
    frames.shift()?.(0);
    expect(states).toEqual([true, true, false]);

    stop();
    viewport.dispatchEvent(new Event("resize"));
    expect(states).toEqual([true, true, false]);
    expect(view.cancelAnimationFrame).toHaveBeenCalled();
  });
});

describe("visualViewportShift", () => {
  it("scales the offset for the popup's offset parent and ignores inactive viewports", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    const viewport = { offsetLeft: 4, offsetTop: 6 };
    expect(
      visualViewportShift(undefined, { visualViewport: viewport } as unknown as Window),
    ).toEqual({
      x: 8,
      y: 12,
    });
    expect(
      visualViewportShift(undefined, {
        visualViewport: { offsetLeft: 0, offsetTop: 0 },
      } as unknown as Window),
    ).toEqual({ x: 0, y: 0 });
    expect(visualViewportShift(undefined, {} as Window)).toEqual({ x: 0, y: 0 });

    const parent = document.createElement("div");
    const popup = document.createElement("div");
    parent.style.transform = "translateX(1px)";
    popup.style.position = "fixed";
    parent.append(popup);
    document.body.append(parent);
    vi.stubGlobal("visualViewport", viewport);
    expect(visualViewportShift(popup)).toEqual({ x: 4, y: 6 });
    parent.style.transform = "none";
    expect(visualViewportShift(popup)).toEqual({ x: 8, y: 12 });
  });
});

describe("sheetPopupBoundary", () => {
  const sheet = (head: Element, surface: Element) => ({
    head: () => head,
    surface: () => surface,
  });

  it("starts at the head's bottom and ends at the surface's", () => {
    const boundary = sheetPopupBoundary(sheet(fake(0, 56), fake(0, 700)));
    expect(boundary?.y).toBe(56);
    expect(boundary?.height).toBe(644);
    expect(boundary?.width).toBe(window.innerWidth);
  });

  it("leaves a popup anchored in the head unbounded", () => {
    const head = fake(0, 56);
    const boundary = sheetPopupBoundary(
      sheet(head, fake(0, 700)),
      () => null,
      () => head,
    );
    expect(boundary).toBeNull();
  });

  it("bounds a popup anchored in the body", () => {
    const boundary = sheetPopupBoundary(
      sheet(fake(0, 56), fake(0, 700)),
      () => null,
      () => fake(200, 240),
    );
    expect(boundary?.y).toBe(56);
    expect(boundary?.height).toBe(644);
  });

  it("falls back to measured values when the sheet parts disappear", async () => {
    let head: Element | null = fake(0, 56);
    let surface: Element | null = fake(56, 700);
    const boundary = sheetPopupBoundary({ head: () => head, surface: () => surface });
    expect(boundary?.y).toBe(56);
    expect(boundary?.height).toBe(644);
    head = null;
    surface = null;
    await Promise.resolve();
    await Promise.resolve();
    expect(boundary?.y).toBe(56);
    expect(boundary?.height).toBe(644);
    expect(boundary?.width).toBe(window.innerWidth);
  });

  it("is empty without a head or surface", () => {
    const boundary = sheetPopupBoundary({ head: () => null, surface: () => null });
    expect(boundary).toBeNull();
  });

  it("measures width and viewport insets in the sheet's own window", () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    const view = frame.contentWindow!;
    Object.defineProperty(view, "innerWidth", { value: 777, configurable: true });
    const doc = frame.contentDocument!;
    const head = doc.createElement("header");
    const surface = doc.createElement("section");
    doc.body.append(head, surface);
    head.getBoundingClientRect = () => rect(0, 56) as DOMRect;
    surface.getBoundingClientRect = () => rect(56, 700) as DOMRect;
    const boundary = sheetPopupBoundary({
      head: () => head,
      surface: () => surface,
    });
    expect(boundary?.width).toBe(777);
    expect(boundary?.y).toBe(56);
    expect(boundary?.height).toBe(644);
  });
});

describe("SheetPopupBoundary", () => {
  const Probe = defineComponent({
    setup() {
      const boundary = useSheetPopupBoundary();
      return () =>
        h(
          "output",
          {
            "data-boundary": boundary.value
              ? `${boundary.value.y}:${boundary.value.height}`
              : "none",
          },
          boundary.value ? `${boundary.value.y}:${boundary.value.height}` : "none",
        );
    },
  });

  it("provides the boundary to descendants and recomputes on resize", async () => {
    let bottom = 56;
    const head = fake(0, 56);
    head.getBoundingClientRect = () => rect(0, bottom) as DOMRect;
    const wrapper = mount(SheetPopupBoundary, {
      props: { head, surface: fake(0, 700) },
      slots: { default: () => h(Probe) },
    });
    await nextTick();
    expect(wrapper.find("output").text()).toBe("56:644");
    bottom = 100;
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    expect(wrapper.find("output").text()).toBe("100:600");
  });

  it("returns no boundary without a provider", async () => {
    const wrapper = mount(Probe);
    await nextTick();
    expect(wrapper.text()).toBe("none");
  });
});

describe("findPopupAnchor", () => {
  it("finds the open trigger that controls something in the positioner", () => {
    document.body.innerHTML = `
      <button data-popup-open data-state="open" aria-controls="panel">Open</button>
      <div id="positioner"><div id="panel"></div></div>`;
    expect(findPopupAnchor(document.getElementById("positioner"))).toBe(
      document.querySelector("[data-popup-open]"),
    );
  });

  it("returns null without a positioner", () => {
    expect(findPopupAnchor(null)).toBeNull();
  });

  it("ignores unrelated aria-controls triggers and finds unnamed tooltip triggers", () => {
    document.body.innerHTML = `
      <button data-popup-open aria-controls="elsewhere"></button>
      <div id="positioner"><span id="panel"></span></div>
      <button data-popup-open aria-controls="panel"></button>`;
    let positioner = document.getElementById("positioner")!;
    expect(findPopupAnchor(positioner)).toBe(document.querySelectorAll("[data-popup-open]")[1]);

    document.body.innerHTML = `
      <div id="positioner"><div data-slot="tooltip-content"></div></div>
      <button data-slot="tooltip-trigger" data-state="open"></button>`;
    positioner = document.getElementById("positioner")!;
    expect(findPopupAnchor(positioner)).toBe(document.querySelector("[data-slot=tooltip-trigger]"));

    document.body.insertAdjacentHTML(
      "beforeend",
      '<button data-slot="tooltip-trigger" data-state="open"></button>',
    );
    expect(findPopupAnchor(positioner)).toBeNull();
  });
});
