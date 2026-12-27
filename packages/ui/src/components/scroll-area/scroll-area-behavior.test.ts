import { defineComponent, nextTick, ref, type Component } from "vue";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import ScrollableListFrame from "./ScrollableListFrame.vue";
import { pageDistance } from "./scroll-geometry";
import { scrollToElement } from "./scroll-to-element";
import { useRailPointer } from "./use-rail-pointer";

const rect = (left: number, top: number, width: number, height: number) =>
  new DOMRect(left, top, width, height);

function createScroller(metrics: {
  clientHeight?: number;
  clientWidth?: number;
  scrollHeight?: number;
  scrollWidth?: number;
  scrollTop?: number;
  scrollLeft?: number;
  left?: number;
  top?: number;
  clientTop?: number;
  clientLeft?: number;
}) {
  const container = document.createElement("div");
  Object.defineProperties(container, {
    clientHeight: { value: metrics.clientHeight ?? 100, configurable: true },
    clientWidth: { value: metrics.clientWidth ?? 100, configurable: true },
    clientTop: { value: metrics.clientTop ?? 0, configurable: true },
    clientLeft: { value: metrics.clientLeft ?? 0, configurable: true },
    scrollHeight: { value: metrics.scrollHeight ?? 300, configurable: true },
    scrollWidth: { value: metrics.scrollWidth ?? 300, configurable: true },
  });
  container.scrollTop = metrics.scrollTop ?? 0;
  container.scrollLeft = metrics.scrollLeft ?? 0;
  vi.spyOn(container, "getBoundingClientRect").mockReturnValue(
    rect(
      metrics.left ?? 0,
      metrics.top ?? 0,
      metrics.clientWidth ?? 100,
      metrics.clientHeight ?? 100,
    ),
  );
  const scrollTo = vi.fn();
  container.scrollTo = scrollTo;
  document.body.append(container);
  return { container, scrollTo };
}

function itemRect(left: number, top: number, width = 20, height = 20) {
  const item = document.createElement("div");
  vi.spyOn(item, "getBoundingClientRect").mockReturnValue(rect(left, top, width, height));
  return item;
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ScrollableListFrame", () => {
  it("binds its frame so absolute gutters can measure the viewport", async () => {
    let resize!: ResizeObserverCallback;
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          resize = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    const wrapper = mount(ScrollableListFrame, {
      props: {
        viewport: "div" as unknown as Component,
        viewportSlot: "test-list",
      },
      slots: { default: "<p>content</p>" },
    });
    const viewport = wrapper.find('[data-slot="test-list"]').element as HTMLElement;
    Object.defineProperties(viewport, {
      clientHeight: { value: 100, configurable: true },
      scrollHeight: { value: 300, configurable: true },
    });

    resize([], {} as ResizeObserver);
    for (let index = 0; index < 10 && frames.length; index += 1) {
      frames.shift()?.(0);
      await nextTick();
    }

    expect(wrapper.find('[data-slot="scroll-area-scrollbar"]').exists()).toBe(true);
  });
});

describe("scrollToElement", () => {
  it("aligns a vertical item and clamps it to the scroll range", () => {
    const { container, scrollTo } = createScroller({
      top: 100,
      clientTop: 4,
      scrollTop: 40,
      scrollHeight: 300,
    });
    scrollToElement(container, itemRect(0, 184), "vertical", {
      block: "start",
      offset: 8,
      behavior: "smooth",
    });
    expect(scrollTo).toHaveBeenCalledWith({ behavior: "smooth", top: 112 });

    scrollTo.mockClear();
    scrollToElement(container, itemRect(0, 0), "vertical", { block: "nearest" });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
  });

  it("keeps an in-view item still when nearest has enough offset room", () => {
    const { container, scrollTo } = createScroller({
      top: 100,
      clientTop: 4,
      scrollTop: 50,
    });
    scrollToElement(container, itemRect(0, 120), "vertical", {
      block: "nearest",
      offset: 8,
    });
    expect(scrollTo).toHaveBeenCalledWith({ top: 50 });

    scrollTo.mockClear();
    scrollToElement(container, itemRect(0, 220), "vertical", {
      block: "nearest",
      offset: 8,
    });
    expect(scrollTo).toHaveBeenCalledWith({ top: 94 });
  });

  it("centres on the cross axis and maps RTL inline edges", () => {
    const { container, scrollTo } = createScroller({ scrollTop: 0 });
    scrollToElement(container, itemRect(0, 150), "vertical", { block: "center" });
    expect(scrollTo).toHaveBeenCalledWith({ top: 110 });

    scrollTo.mockClear();
    const rtl = createScroller({ scrollLeft: -20, scrollWidth: 200 });
    rtl.container.dir = "rtl";
    scrollToElement(rtl.container, itemRect(20, 0), "horizontal", {
      block: "start",
      offset: 0,
    });
    expect(rtl.scrollTo).toHaveBeenCalledWith({ left: -80 });
  });

  it("scrolls only the axes the area owns", () => {
    const { container, scrollTo } = createScroller({});
    scrollToElement(container, itemRect(150, 0), "horizontal", {});
    expect(scrollTo.mock.calls[0]?.[0]).not.toHaveProperty("top");
    expect(scrollTo.mock.calls[0]?.[0]).toHaveProperty("left", 150);

    scrollTo.mockClear();
    scrollToElement(container, itemRect(150, 0), "both", {});
    expect(scrollTo.mock.calls[0]?.[0]).toHaveProperty("top");
    expect(scrollTo.mock.calls[0]?.[0]).toHaveProperty("left");
  });
});

type PointerInit = {
  button?: number;
  clientX?: number;
  clientY?: number;
  pointerId?: number;
  pointerType?: string;
  currentTarget: EventTarget;
};

function pointerEvent(type: string, init: PointerInit): PointerEvent {
  const event = new MouseEvent(type, {
    button: init.button ?? 0,
    cancelable: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
  });
  Object.defineProperties(event, {
    currentTarget: { value: init.currentTarget, configurable: true },
    pointerId: { value: init.pointerId ?? 1 },
    pointerType: { value: init.pointerType ?? "mouse" },
  });
  return event as unknown as PointerEvent;
}

function mountRail(axis: "x" | "y", containerMetrics: Record<string, number> = {}) {
  const { container, scrollTo } = createScroller(containerMetrics);
  const scrollBy = vi.fn();
  container.scrollBy = scrollBy;
  const rail = document.createElement("div");
  const thumb = document.createElement("div");
  rail.append(thumb);
  document.body.append(rail);
  Object.defineProperties(rail, {
    clientHeight: { value: 100, configurable: true },
    clientWidth: { value: 100, configurable: true },
  });
  Object.defineProperties(thumb, {
    offsetHeight: { value: 20, configurable: true },
    offsetWidth: { value: 20, configurable: true },
  });
  let captured: number | undefined;
  const setPointerCapture = vi.fn((pointerId: number) => {
    captured = pointerId;
  });
  const hasPointerCapture = vi.fn((pointerId: number) => captured === pointerId);
  const releasePointerCapture = vi.fn((pointerId: number) => {
    if (captured === pointerId) captured = undefined;
  });
  Object.assign(thumb, {
    hasPointerCapture,
    releasePointerCapture,
    setPointerCapture,
  });

  const changes: boolean[] = [];
  let api!: ReturnType<typeof useRailPointer>;
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useRailPointer({
          axis,
          containerRef: ref(container),
          onDraggingChange: (dragging) => changes.push(dragging),
        });
        return () => null;
      },
    }),
  );

  return {
    api,
    changes,
    container,
    hasPointerCapture,
    rail,
    releasePointerCapture,
    scrollBy,
    scrollTo,
    setPointerCapture,
    thumb,
    wrapper,
  };
}

describe("useRailPointer", () => {
  it("pages toward a mouse press on the rail and ignores touch", () => {
    const rail = mountRail("y", { clientHeight: 400 });
    vi.spyOn(rail.thumb, "getBoundingClientRect").mockReturnValue(rect(0, 20, 10, 20));

    rail.api.railHandlers.onPointerdown(
      pointerEvent("pointerdown", { clientY: 10, currentTarget: rail.rail }),
    );
    expect(rail.scrollBy).toHaveBeenLastCalledWith({
      behavior: "smooth",
      top: -pageDistance(400),
    });

    const touch = pointerEvent("pointerdown", {
      clientY: 10,
      currentTarget: rail.rail,
      pointerType: "touch",
    });
    rail.api.railHandlers.onPointerdown(touch);
    expect(rail.scrollBy).toHaveBeenCalledTimes(1);
    expect(touch.defaultPrevented).toBe(false);
  });

  it("drags the thumb by its pointer id and scales the scroll distance", () => {
    const rail = mountRail("y", { clientHeight: 100, scrollHeight: 300 });
    rail.container.scrollTop = 10;

    const down = pointerEvent("pointerdown", {
      clientY: 50,
      currentTarget: rail.thumb,
      pointerId: 7,
    });
    rail.api.thumbHandlers.onPointerdown(down);
    expect(down.defaultPrevented).toBe(true);
    expect(rail.setPointerCapture).toHaveBeenCalledWith(7);
    expect(rail.changes).toEqual([true]);

    rail.api.thumbHandlers.onPointermove(
      pointerEvent("pointermove", {
        clientY: 70,
        currentTarget: rail.thumb,
        pointerId: 8,
      }),
    );
    expect(rail.container.scrollTop).toBe(10);
    rail.api.thumbHandlers.onPointermove(
      pointerEvent("pointermove", {
        clientY: 70,
        currentTarget: rail.thumb,
        pointerId: 7,
      }),
    );
    expect(rail.container.scrollTop).toBe(60);

    rail.api.thumbHandlers.onPointerup(
      pointerEvent("pointerup", { currentTarget: rail.thumb, pointerId: 8 }),
    );
    expect(rail.changes).toEqual([true]);
    rail.api.thumbHandlers.onPointerup(
      pointerEvent("pointerup", { currentTarget: rail.thumb, pointerId: 7 }),
    );
    expect(rail.changes).toEqual([true, false]);
  });

  it("releases capture and dragging when the gutter unmounts mid-drag", () => {
    const rail = mountRail("y");
    rail.api.thumbHandlers.onPointerdown(
      pointerEvent("pointerdown", {
        currentTarget: rail.thumb,
        pointerId: 7,
      }),
    );
    rail.wrapper.unmount();
    expect(rail.hasPointerCapture).toHaveBeenCalledWith(7);
    expect(rail.releasePointerCapture).toHaveBeenCalledWith(7);
    expect(rail.api.dragging.value).toBe(false);
    expect(rail.changes).toEqual([true, false]);
  });
});
