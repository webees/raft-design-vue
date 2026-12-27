import { defineComponent, h, nextTick } from "vue";
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import BannerAction from "./BannerAction.vue";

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

const geometry = {
  text: rect(300, 20),
  lineHeight: 20,
  gap: "8px",
  contentWidth: 100,
  button: rect(40, 16),
};

const resetGeometry = () => {
  geometry.text = rect(300, 20);
  geometry.lineHeight = 20;
  geometry.gap = "8px";
  geometry.contentWidth = 100;
  geometry.button = rect(40, 16);
};

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  callback: ResizeObserverCallback;
  disconnect = vi.fn();
  observe = vi.fn();
  unobserve = vi.fn();
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }
  emit() {
    this.callback([], this as unknown as ResizeObserver);
  }
}

const Host = defineComponent({
  props: { close: Boolean },
  setup(props) {
    return () =>
      h("div", { "data-slot": "banner" }, [
        h("div", { "data-slot": "banner-description" }, "Text"),
        h(BannerAction, null, () => [h("button", { type: "button" }, "Go")]),
        ...(props.close ? [h("button", { "data-banner-close": "" })] : []),
      ]);
  },
});

function mountHost(props: { close?: boolean } = {}) {
  return mount(Host, { props, attachTo: document.body });
}

function actionOf(wrapper: ReturnType<typeof mountHost>) {
  return wrapper.find('[data-slot="banner-action"]');
}

const frames: FrameRequestCallback[] = [];

function flushFrames() {
  const pending = frames.splice(0);
  for (const frame of pending) frame(0);
}

beforeEach(() => {
  resetGeometry();
  FakeResizeObserver.instances = [];
  frames.length = 0;
  document.body.innerHTML = "";
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  vi.spyOn(window, "getComputedStyle").mockImplementation((element) => {
    if (element.getAttribute("data-slot") === "banner-description") {
      return { lineHeight: `${geometry.lineHeight}px` } as CSSStyleDeclaration;
    }
    if (element.getAttribute("data-slot") === "banner") {
      return { columnGap: geometry.gap } as CSSStyleDeclaration;
    }
    return {} as CSSStyleDeclaration;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.getAttribute("data-slot") === "banner-description") return geometry.text;
    if (this.tagName === "BUTTON") return geometry.button;
    return rect(0, 0);
  });
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.tagName === "BUTTON") return [geometry.button] as unknown as DOMRectList;
    return [] as unknown as DOMRectList;
  });
  vi.spyOn(document, "createRange").mockImplementation(
    () =>
      ({
        selectNodeContents: () => {},
        getBoundingClientRect: () => rect(geometry.contentWidth, geometry.lineHeight),
      }) as unknown as Range,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("useBannerWrap", () => {
  it("wraps when the banner also renders a close button", async () => {
    const wrapper = mountHost({ close: true });
    await nextTick();
    expect(actionOf(wrapper).attributes("data-wrap")).toBe("");
  });

  it("wraps when the description takes more than one line", async () => {
    geometry.text = rect(300, 60);
    const wrapper = mountHost();
    await nextTick();
    expect(actionOf(wrapper).attributes("data-wrap")).toBe("");
  });

  it("stays inline for a single line without a wrap step", async () => {
    const wrapper = mountHost();
    await nextTick();
    expect(actionOf(wrapper).attributes("data-wrap")).toBeUndefined();
  });

  it("unwraps once the single line fits beside the actions", async () => {
    geometry.text = rect(300, 60);
    const wrapper = mountHost();
    await nextTick();
    expect(actionOf(wrapper).attributes("data-wrap")).toBe("");

    geometry.text = rect(300, 20);
    FakeResizeObserver.instances[0]?.emit();
    flushFrames();
    await nextTick();
    expect(actionOf(wrapper).attributes("data-wrap")).toBeUndefined();
  });

  it("keeps wrapping while the single line still does not fit", async () => {
    geometry.text = rect(300, 60);
    const wrapper = mountHost();
    await nextTick();

    geometry.text = rect(50, 20);
    geometry.contentWidth = 200;
    FakeResizeObserver.instances[0]?.emit();
    flushFrames();
    await nextTick();
    expect(actionOf(wrapper).attributes("data-wrap")).toBe("");
  });

  it("measures again after fonts finish loading and cleans up on unmount", async () => {
    const ready = Promise.resolve();
    const fonts = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      ready,
    };
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });

    const wrapper = mountHost();
    await nextTick();
    expect(fonts.addEventListener).toHaveBeenCalledWith("loadingdone", expect.any(Function));
    expect(FakeResizeObserver.instances[0]?.observe).toHaveBeenCalled();

    geometry.text = rect(300, 60);
    await ready;
    flushFrames();
    await nextTick();
    expect(actionOf(wrapper).attributes("data-wrap")).toBe("");

    wrapper.unmount();
    expect(fonts.removeEventListener).toHaveBeenCalledWith("loadingdone", expect.any(Function));
    expect(FakeResizeObserver.instances[0]?.disconnect).toHaveBeenCalled();
  });
});
