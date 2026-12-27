import { defineComponent, h, nextTick, ref } from "vue";
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useScrollbars } from "./use-scrollbars";

type Size = {
  clientHeight: number;
  clientWidth: number;
  scrollHeight: number;
  scrollWidth: number;
  scrollLeft: number;
  scrollTop: number;
  clientTop: number;
  clientLeft: number;
};

const box = (element: Element, partial: Partial<Size>) => {
  const values: Size = {
    clientHeight: 0,
    clientWidth: 0,
    scrollHeight: 0,
    scrollWidth: 0,
    scrollLeft: 0,
    scrollTop: 0,
    clientTop: 0,
    clientLeft: 0,
    ...partial,
  };
  for (const key of Object.keys(values) as Array<keyof Size>) {
    Object.defineProperty(element, key, {
      configurable: true,
      get: () => values[key],
      set: (value: number) => {
        values[key] = value;
      },
    });
  }
  return values;
};

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  callback: ResizeObserverCallback;
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }
  notify() {
    this.callback([], this as unknown as ResizeObserver);
  }
}

const frames: FrameRequestCallback[] = [];

const flushFrames = () => {
  const pending = frames.splice(0);
  for (const frame of pending) frame(0);
};

const wrappers: Array<{ unmount: () => void }> = [];

type HostOptions = {
  hasContent?: boolean;
  gutters?: boolean;
  guttersPosition?: "absolute" | "sticky";
  fade?: boolean;
  trigger?: "hover" | "scroll" | "none";
  hideDelay?: number;
  orientation?: "both" | "vertical" | "horizontal";
};

function mountHost(options: HostOptions = {}) {
  let api!: ReturnType<typeof useScrollbars>;
  const edgeChanges = vi.fn();
  const guttersPosition = options.guttersPosition ?? "absolute";
  const sharedRoot = ref<HTMLElement | null>(null);
  const container = ref<HTMLElement | null>(null);
  const content = ref<HTMLElement | null>(null);
  const gutters = ref<HTMLElement | null>(null);

  const Host = defineComponent({
    setup() {
      api = useScrollbars({
        rootRef: sharedRoot,
        containerRef: guttersPosition === "sticky" ? sharedRoot : container,
        contentRef: options.hasContent === false ? undefined : content,
        fadeRef: content,
        guttersRef: gutters,
        orientation: () => options.orientation ?? "both",
        hideDelay: () => options.hideDelay ?? 120,
        trigger: () => options.trigger ?? "hover",
        guttersPosition: () => guttersPosition,
        fade: () => options.fade ?? false,
        onEdgeChange: edgeChanges,
      });
      return () =>
        h(
          "div",
          {
            ref: sharedRoot,
            class:
              guttersPosition === "sticky"
                ? "root r-scroll-area--sticky-gutters"
                : "root r-scroll-area--absolute-gutters",
          },
          [
            ...(guttersPosition === "sticky"
              ? options.hasContent === false
                ? []
                : [h("div", { ref: content, class: "content" })]
              : [
                  h(
                    "div",
                    {
                      ref: container,
                      class:
                        guttersPosition === "absolute"
                          ? "container r-scroll-area__container"
                          : "container",
                    },
                    [
                      ...(options.hasContent === false
                        ? []
                        : [h("div", { ref: content, class: "content" })]),
                    ],
                  ),
                ]),
            ...(options.gutters === false ? [] : [h("div", { ref: gutters, class: "gutters" })]),
            h("div", { class: "rail rail-y" }, [
              h("div", {
                class: "thumb thumb-y",
                ref: (element: unknown) => api.setYThumbRef(element as HTMLElement | null),
              }),
            ]),
            h("div", { class: "rail rail-x" }, [
              h("div", {
                class: "thumb thumb-x",
                ref: (element: unknown) => api.setXThumbRef(element as HTMLElement | null),
              }),
            ]),
          ],
        );
    },
  });

  const wrapper = mount(Host, { attachTo: document.body });
  wrappers.push(wrapper);
  return { wrapper, api, container, gutters, content, edgeChanges };
}

function setScrollFrame(wrapper: ReturnType<typeof mountHost>["wrapper"]) {
  const container = wrapper.find(".container").element as HTMLElement;
  const sizes = box(container, {
    clientHeight: 100,
    clientWidth: 100,
    scrollHeight: 300,
    scrollWidth: 300,
  });
  box(wrapper.find(".rail-y").element, { clientHeight: 100 });
  box(wrapper.find(".rail-x").element, { clientWidth: 100 });
  return { container, sizes };
}

beforeEach(() => {
  FakeResizeObserver.instances = [];
  frames.length = 0;
  document.body.innerHTML = "";
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.stubGlobal("CSS", { supports: vi.fn(() => false) });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

async function settle() {
  await nextTick();
  flushFrames();
  await nextTick();
}

describe("useScrollbars", () => {
  it("measures the container, reveals both rails and reports the edges", async () => {
    const { wrapper, api, gutters, edgeChanges } = mountHost({ gutters: true });
    await nextTick();
    const { sizes } = setScrollFrame(wrapper);
    api.measure(true);
    await settle();

    expect(api.scrollable()).toBe(true);
    expect(api.rails).toEqual({ xRail: true, yRail: true });
    const root = wrapper.find(".root").element;
    expect(root.classList.contains("r-scroll-area--overflow-y-end")).toBe(true);
    expect(root.classList.contains("r-scroll-area--overflow-x-end")).toBe(true);
    expect(root.classList.contains("r-scroll-area--overflow-y-start")).toBe(false);
    expect(edgeChanges).toHaveBeenLastCalledWith({
      bottom: false,
      left: true,
      right: false,
      top: true,
    });

    const thumbY = wrapper.find(".thumb-y").element as HTMLElement;
    expect(thumbY.style.transform).toContain("translate3d");
    expect(thumbY.style.getPropertyValue("--r-scroll-area-thumb-length")).toBe("");

    sizes.scrollTop = 200;
    sizes.scrollLeft = 200;
    sizes.scrollHeight = 300;
    api.measure(true);
    await settle();
    expect(root.classList.contains("r-scroll-area--overflow-y-start")).toBe(true);
    expect(root.classList.contains("r-scroll-area--overflow-y-end")).toBe(false);
    expect(gutters.value?.className).toBe("gutters");
  });

  it("writes fade variables on the container or the content wrapper", async () => {
    const { wrapper, api } = mountHost({ fade: true });
    await nextTick();
    const { container } = setScrollFrame(wrapper);
    api.measure(true);
    await settle();
    expect(container.style.getPropertyValue("--r-scroll-area-overflow-y-end")).toBe("200px");
    expect(container.style.getPropertyValue("--r-scroll-area-overflow-x-end")).toBe("200px");

    wrapper.unmount();
    wrappers.length = 0;
    const sticky = mountHost({
      fade: true,
      guttersPosition: "sticky",
      gutters: true,
    });
    await nextTick();
    const root = sticky.wrapper.find(".root").element as HTMLElement;
    box(root, { clientHeight: 100, clientWidth: 100, scrollHeight: 300, scrollWidth: 300 });
    box(sticky.wrapper.find(".rail-y").element, { clientHeight: 100 });
    box(sticky.wrapper.find(".rail-x").element, { clientWidth: 100 });
    sticky.api.measure(true);
    await settle();
    expect(sticky.content.value?.style.getPropertyValue("--r-scroll-area-overflow-y-end")).toBe(
      "200px",
    );
    expect(sticky.wrapper.find(".gutters").element.getAttribute("style")).toContain(
      "--r-scroll-area-viewport-height",
    );
  });

  it("marks the gutters as scrolling and clears it after the idle delay", async () => {
    vi.useFakeTimers();
    const { wrapper, api } = mountHost({ gutters: true, hideDelay: 150 });
    await nextTick();
    const { container } = setScrollFrame(wrapper);
    api.measure(true);
    await settle();
    const gutters = wrapper.find(".gutters").element;

    container.dispatchEvent(new Event("scroll"));
    expect(gutters.classList.contains("r-scroll-area__gutters--scrolling")).toBe(true);
    expect(frames).toHaveLength(1);
    container.dispatchEvent(new Event("scroll"));
    expect(frames).toHaveLength(1);
    vi.advanceTimersByTime(149);
    expect(gutters.classList.contains("r-scroll-area__gutters--scrolling")).toBe(true);
    vi.advanceTimersByTime(1);
    expect(gutters.classList.contains("r-scroll-area__gutters--scrolling")).toBe(false);
  });

  it("toggles dragging and draws immediately when requestAnimationFrame is missing", async () => {
    const { wrapper, api, gutters } = mountHost({ gutters: true });
    await nextTick();
    setScrollFrame(wrapper);
    api.measure(true);
    await settle();
    api.setDragging(true);
    expect(gutters.value?.classList.contains("r-scroll-area__gutters--dragging")).toBe(true);
    api.setDragging(false);
    expect(gutters.value?.classList.contains("r-scroll-area__gutters--dragging")).toBe(false);

    vi.stubGlobal("requestAnimationFrame", undefined);
    api.scheduleFrame(false);
    expect((wrapper.find(".thumb-y").element as HTMLElement).style.transform).toContain(
      "translate3d",
    );
  });

  it("remounts measurement through resize notifications", async () => {
    const { wrapper, api } = mountHost({ gutters: true });
    await nextTick();
    const { container, sizes } = setScrollFrame(wrapper);
    api.measure(true);
    await settle();
    sizes.scrollHeight = 500;
    FakeResizeObserver.instances.at(-1)?.notify();
    await settle();
    expect(wrapper.find(".rail-y").exists()).toBe(true);
    expect(container.style.getPropertyValue("--r-scroll-area-overflow-y-end")).toBe("");
  });

  it("warns once about sticky gutters laid out in a grid, row or gapped column", async () => {
    const cases: Array<{ style: Record<string, string>; warning: RegExp | null }> = [
      { style: { display: "grid" }, warning: /is a grid/ },
      { style: { display: "flex", flexDirection: "row" }, warning: /is a flex row/ },
      {
        style: { display: "flex", flexDirection: "column", rowGap: "8px" },
        warning: /gap/,
      },
      { style: { display: "flex", flexDirection: "column", rowGap: "0px" }, warning: null },
      { style: { display: "block" }, warning: null },
    ];

    for (const { style, warning } of cases) {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const view = mountHost({ guttersPosition: "sticky", gutters: true });
      await nextTick();
      const root = view.wrapper.find(".root").element as HTMLElement;
      const original = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
        const computed = original(element, pseudo);
        if (element !== root) return computed;
        return new Proxy(computed, {
          get(target, property) {
            if (typeof property === "string" && property in style) return style[property];
            const value = Reflect.get(target, property, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        }) as CSSStyleDeclaration;
      });
      view.api.measure(true);
      if (warning) {
        expect(warn).toHaveBeenCalledTimes(1);
        expect(String(warn.mock.calls[0]?.[0])).toMatch(warning);
        view.api.measure(true);
        expect(warn).toHaveBeenCalledTimes(1);
      } else {
        expect(warn).not.toHaveBeenCalled();
      }
      view.wrapper.unmount();
      wrappers.length = 0;
      document.body.innerHTML = "";
      vi.restoreAllMocks();
      vi.stubGlobal("ResizeObserver", FakeResizeObserver);
      vi.stubGlobal("CSS", { supports: vi.fn(() => false) });
      vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
        frames.push(callback);
        return frames.length;
      });
      vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    }
  });

  it("observes replaced children of a container without a content element", async () => {
    const { wrapper, api } = mountHost({ hasContent: false });
    await nextTick();
    setScrollFrame(wrapper);
    api.measure(true);
    await settle();
    const container = wrapper.find(".container").element;
    const observer = FakeResizeObserver.instances.at(-1)!;
    observer.observe.mockClear();
    observer.unobserve.mockClear();

    const items = document.createElement("div");
    items.setAttribute("data-slot", "virtual-list-items");
    const visible = document.createElement("div");
    visible.setAttribute("data-slot", "virtual-list-visible-items");
    items.append(visible);
    container.append(items);
    await Promise.resolve();
    await nextTick();
    expect(observer.observe).toHaveBeenCalledWith(visible);

    const plain = document.createElement("div");
    container.append(plain);
    await Promise.resolve();
    await nextTick();
    expect(observer.observe).toHaveBeenCalledWith(plain);

    items.remove();
    plain.remove();
    await Promise.resolve();
    await nextTick();
    expect(observer.unobserve).toHaveBeenCalledWith(visible);
    expect(observer.unobserve).toHaveBeenCalledWith(plain);
  });

  it("uses the timeline variables when CSS scroll timelines drive absolute gutters", async () => {
    vi.stubGlobal("CSS", { supports: vi.fn(() => true) });
    const { wrapper, api } = mountHost({ gutters: true });
    await nextTick();
    setScrollFrame(wrapper);
    api.measure(true);
    await settle();
    const thumbY = wrapper.find(".thumb-y").element as HTMLElement;
    expect(thumbY.style.getPropertyValue("--r-scroll-area-thumb-length")).not.toBe("");
    expect(thumbY.style.transform).toBe("");
  });

  it("uses the timeline variables when sticky gutters share the root and container", async () => {
    vi.stubGlobal("CSS", { supports: vi.fn(() => true) });
    const { wrapper, api } = mountHost({ guttersPosition: "sticky", gutters: true });
    await nextTick();
    const root = wrapper.find(".root").element as HTMLElement;
    box(root, { clientHeight: 100, clientWidth: 100, scrollHeight: 300, scrollWidth: 300 });
    box(wrapper.find(".rail-y").element, { clientHeight: 100 });
    box(wrapper.find(".rail-x").element, { clientWidth: 100 });
    api.measure(true);
    await settle();
    const thumbY = wrapper.find(".thumb-y").element as HTMLElement;
    expect(thumbY.style.getPropertyValue("--r-scroll-area-thumb-length")).not.toBe("");
    expect(thumbY.style.transform).toBe("");
  });

  it("guards measure and draw after the refs detach", async () => {
    const { wrapper, api } = mountHost({ gutters: true });
    await nextTick();
    setScrollFrame(wrapper);
    api.measure(true);
    await settle();
    wrapper.unmount();
    wrappers.length = 0;
    expect(() => api.measure(true)).not.toThrow();
    expect(() => api.setDragging(true)).not.toThrow();
    api.scheduleFrame(false);
    expect(() => flushFrames()).not.toThrow();
  });
});
