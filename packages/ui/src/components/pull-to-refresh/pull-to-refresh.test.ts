import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref, type Ref } from "vue";

import PullToRefreshIndicator from "./PullToRefreshIndicator.vue";
import {
  detectPullToRefreshPlatform,
  usePullToRefresh,
  type PullToRefresh,
} from "./use-pull-to-refresh";

function mediaQuery() {
  return {
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as MediaQueryList;
}

function touch(
  type: "touchstart" | "touchmove" | "touchend" | "touchcancel",
  y: number,
  fingers = 1,
) {
  const event = new Event(type, { bubbles: true, cancelable: true }) as TouchEvent;
  Object.defineProperty(event, "touches", {
    value:
      type === "touchend" || type === "touchcancel"
        ? []
        : Array.from({ length: fingers }, (_, index) => ({ clientX: index, clientY: y })),
  });
  return event;
}

describe("usePullToRefresh", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", vi.fn(mediaQuery));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rebinds gesture options and always calls the latest refresh callback", async () => {
    const threshold = ref(100);
    let currentRefresh = vi.fn(async () => {});
    let resultRef!: Ref<PullToRefresh>;
    const Host = defineComponent({
      setup() {
        const scroller = ref<HTMLElement | null>(null);
        const result = usePullToRefresh(scroller, {
          get onRefresh() {
            return currentRefresh;
          },
          threshold: () => threshold.value,
          platform: "default",
        });
        resultRef = result;
        return () => h("div", { ref: scroller });
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    const scroller = wrapper.element as HTMLElement;

    threshold.value = 250;
    await nextTick();
    scroller.dispatchEvent(touch("touchstart", 0));
    scroller.dispatchEvent(touch("touchmove", 210));
    scroller.dispatchEvent(touch("touchend", 210));
    await nextTick();
    expect(currentRefresh).not.toHaveBeenCalled();

    threshold.value = 100;
    currentRefresh = vi.fn(() => new Promise<void>(() => {}));
    await nextTick();
    scroller.dispatchEvent(touch("touchstart", 0));
    scroller.dispatchEvent(touch("touchmove", 210));
    scroller.dispatchEvent(touch("touchend", 210));
    await nextTick();
    expect(currentRefresh).toHaveBeenCalledOnce();
    expect(resultRef.value.state).toBe("refreshing");
    wrapper.unmount();
  });

  it("updates platform metadata while gestures are disabled", async () => {
    const platform = ref<"default" | "android">("default");
    let resultRef!: Ref<PullToRefresh>;
    const Host = defineComponent({
      setup() {
        const scroller = ref<HTMLElement | null>(null);
        const result = usePullToRefresh(scroller, {
          onRefresh: async () => {},
          disabled: true,
          platform: () => platform.value,
        });
        resultRef = result;
        return () => h("div", { ref: scroller });
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    expect(resultRef.value.platform).toBe("default");

    platform.value = "android";
    await nextTick();
    expect(resultRef.value.platform).toBe("android");
    wrapper.unmount();
  });

  it("detects the platform from user agent hints and fallback user agents", () => {
    expect(detectPullToRefreshPlatform(undefined)).toBe(
      /android/i.test(navigator.userAgent) ? "android" : "default",
    );
    const hinted = {
      navigator: { userAgentData: { platform: "Android" } },
    } as unknown as Window;
    const otherHint = {
      navigator: { userAgentData: { platform: "iOS" } },
    } as unknown as Window;
    const legacy = {
      navigator: { userAgent: "Mozilla/5.0 (Linux; Android 14)" },
    } as unknown as Window;
    const missing = {} as unknown as Window;
    expect(detectPullToRefreshPlatform(hinted)).toBe("android");
    expect(detectPullToRefreshPlatform(otherHint)).toBe("default");
    expect(detectPullToRefreshPlatform(legacy)).toBe("android");
    expect(detectPullToRefreshPlatform(missing)).toBe("default");
  });

  it("ignores editable targets, multi-touch, scrolled content and cancellation events", async () => {
    const onRefresh = vi.fn(async () => {});
    let resultRef!: Ref<PullToRefresh>;
    const Host = defineComponent({
      setup() {
        const scroller = ref<HTMLElement | null>(null);
        const result = usePullToRefresh(scroller, { onRefresh });
        resultRef = result;
        return () => h("div", { ref: scroller }, [h("input", { readonly: true })]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    const scroller = wrapper.element as HTMLElement;
    const input = scroller.querySelector("input") as HTMLInputElement;

    input.dispatchEvent(touch("touchstart", 0));
    scroller.dispatchEvent(touch("touchmove", 200));
    scroller.dispatchEvent(touch("touchend", 200));
    expect(resultRef.value.state).toBe("idle");

    scroller.dispatchEvent(touch("touchstart", 0));
    scroller.dispatchEvent(touch("touchmove", 200, 2));
    scroller.dispatchEvent(touch("touchend", 200));
    expect(resultRef.value.state).toBe("idle");

    scroller.scrollTop = 40;
    scroller.dispatchEvent(touch("touchstart", 0));
    scroller.dispatchEvent(touch("touchmove", 200));
    scroller.dispatchEvent(touch("touchend", 200));
    expect(resultRef.value.state).toBe("idle");
    scroller.scrollTop = 0;

    scroller.dispatchEvent(touch("touchstart", 0));
    scroller.dispatchEvent(new Event("contextmenu", { bubbles: true, cancelable: true }));
    scroller.dispatchEvent(touch("touchmove", 200));
    scroller.dispatchEvent(touch("touchend", 200));
    expect(resultRef.value.state).toBe("idle");

    scroller.dispatchEvent(touch("touchstart", 0));
    scroller.dispatchEvent(touch("touchcancel", 0));
    scroller.dispatchEvent(touch("touchstart", 0));
    scroller.dispatchEvent(new Event("dragstart", { bubbles: true, cancelable: true }));
    scroller.dispatchEvent(new Event("contextmenu", { bubbles: true, cancelable: true }));
    expect(onRefresh).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("settles after rejected and synchronous throwing refresh handlers", async () => {
    const handlers = [
      vi.fn(async () => {
        throw new Error("rejected");
      }),
      vi.fn(() => {
        throw new Error("sync");
      }),
    ];
    for (const onRefresh of handlers) {
      let resultRef!: Ref<PullToRefresh>;
      const Host = defineComponent({
        setup() {
          const scroller = ref<HTMLElement | null>(null);
          const result = usePullToRefresh(scroller, { onRefresh, threshold: 10 });
          resultRef = result;
          return () => h("div", { ref: scroller });
        },
      });
      const wrapper = mount(Host, { attachTo: document.body });
      await nextTick();
      const scroller = wrapper.element as HTMLElement;
      scroller.dispatchEvent(touch("touchstart", 0));
      scroller.dispatchEvent(touch("touchmove", 80));
      scroller.dispatchEvent(touch("touchend", 80));
      await Promise.resolve();
      await Promise.resolve();
      await nextTick();
      expect(onRefresh).toHaveBeenCalledOnce();
      expect(resultRef.value.state).toBe("idle");
      wrapper.unmount();
    }
  });

  it("arms Android gestures without latching and vibrates once", async () => {
    const vibrate = vi.fn();
    Object.defineProperty(window.navigator, "vibrate", {
      value: vibrate,
      configurable: true,
    });
    const onRefresh = vi.fn(() => new Promise<void>(() => {}));
    let resultRef!: Ref<PullToRefresh>;
    const Host = defineComponent({
      setup() {
        const scroller = ref<HTMLElement | null>(null);
        const result = usePullToRefresh(scroller, {
          onRefresh,
          platform: "android",
          threshold: 40,
        });
        resultRef = result;
        return () => h("div", { ref: scroller });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    const scroller = wrapper.element as HTMLElement;
    scroller.dispatchEvent(touch("touchstart", 0));
    scroller.dispatchEvent(touch("touchmove", 100));
    expect(resultRef.value.progress).toBe(1);
    expect(vibrate).toHaveBeenCalledWith(10);
    scroller.dispatchEvent(touch("touchmove", 60));
    expect(resultRef.value.progress).toBeLessThan(1);
    scroller.dispatchEvent(touch("touchmove", 100));
    expect(resultRef.value.progress).toBe(1);
    scroller.dispatchEvent(touch("touchend", 100));
    expect(resultRef.value.state).toBe("refreshing");
    expect(onRefresh).toHaveBeenCalledOnce();
    wrapper.unmount();
  });
});

describe("PullToRefreshIndicator", () => {
  it("lets callers replace rendered metadata", () => {
    const wrapper = mount(PullToRefreshIndicator, {
      props: {
        pull: { state: "pulling", distance: 20, progress: 0.2, platform: "default" },
        label: "Refreshing",
      },
      attrs: { "data-slot": "custom-indicator", "data-state": "custom" },
    });
    expect(wrapper.attributes("data-slot")).toBe("custom-indicator");
    expect(wrapper.attributes("data-state")).toBe("custom");
  });

  it("keeps the decorative spinner out of the accessibility tree", () => {
    const wrapper = mount(PullToRefreshIndicator, {
      props: {
        pull: { state: "pulling", distance: 20, progress: 0.2, platform: "default" },
        label: "Refreshing",
      },
    });
    const spinner = wrapper.get('[data-slot="spinner"]');
    expect(spinner.attributes("role")).toBe("presentation");
    expect(spinner.attributes("aria-hidden")).toBe("true");
  });

  it("animates Android refresh completion and cancellation", async () => {
    const wrapper = mount(PullToRefreshIndicator, {
      props: {
        pull: { state: "idle", distance: 0, progress: 0, platform: "android" },
        label: "Refreshing",
      },
    });
    const surface = wrapper.get('[data-slot="pull-to-refresh-surface"]');
    await wrapper.setProps({
      pull: { state: "refreshing", distance: 70, progress: 1, platform: "android" },
    });
    expect(wrapper.attributes("data-state")).toBe("refreshing");
    await wrapper.setProps({
      pull: { state: "refreshing", distance: 85, progress: 1, platform: "android" },
    });
    await wrapper.setProps({
      pull: { state: "idle", distance: 0, progress: 0, platform: "android" },
    });
    expect(surface.attributes("data-exit")).toBe("finish");
    expect(wrapper.attributes("data-state")).toBe("idle");
    await surface.trigger("transitionend", { propertyName: "scale" });
    expect(wrapper.get('[data-slot="pull-to-refresh-surface"]').attributes("data-exit")).toBe(
      "finish",
    );

    await wrapper.setProps({
      pull: { state: "refreshing", distance: 30, progress: 1, platform: "android" },
    });
    await wrapper.setProps({
      pull: { state: "idle", distance: 0, progress: 0, platform: "android" },
    });
    await surface.trigger("transitionend", { propertyName: "opacity" });
    expect(surface.attributes("data-exit")).toBe("finish");

    await wrapper.setProps({
      pull: { state: "pulling", distance: 20, progress: 0.2, platform: "default" },
    });
    expect(wrapper.attributes("data-pull-step")).toBe("0");
    await wrapper.setProps({
      pull: { state: "pulling", distance: 70, progress: 0.7, platform: "default" },
    });
    expect(wrapper.attributes("data-pull-step")).toBe("2");
  });
});
