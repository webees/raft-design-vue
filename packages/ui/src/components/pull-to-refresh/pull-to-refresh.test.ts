import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref, type Ref } from "vue";

import PullToRefreshIndicator from "./PullToRefreshIndicator.vue";
import { usePullToRefresh, type PullToRefresh } from "./use-pull-to-refresh";

function mediaQuery() {
  return {
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as MediaQueryList;
}

function touch(type: "touchstart" | "touchmove" | "touchend", y: number) {
  const event = new Event(type, { bubbles: true, cancelable: true }) as TouchEvent;
  Object.defineProperty(event, "touches", {
    value: type === "touchend" ? [] : [{ clientX: 0, clientY: y }],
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
});
