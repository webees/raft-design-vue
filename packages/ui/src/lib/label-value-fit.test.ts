import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useLabelValueFit } from "./label-value-fit";

const rect = (width: number): DOMRect =>
  ({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    width,
    height: 20,
    right: width,
    bottom: 20,
    toJSON: () => ({}),
  }) as DOMRect;

const PARTS = { label: "[data-label]", value: "[data-value]" };

describe("useLabelValueFit", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("stacks for one-line and min-content overflow and restores inline styles", () => {
    const resizeCallbacks: (() => void)[] = [];
    const mutationCallbacks: (() => void)[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          resizeCallbacks.push(() => callback([], this as unknown as ResizeObserver));
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      "MutationObserver",
      class {
        constructor(callback: MutationCallback) {
          mutationCallbacks.push(() => callback([], this as unknown as MutationObserver));
        }
        observe() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      },
    );
    vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
      run(0);
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const list = document.createElement("dl");
    const label = document.createElement("dt");
    label.dataset.label = "";
    label.textContent = "Label";
    label.style.width = "120px";
    label.style.whiteSpace = "pre";
    const value = document.createElement("dd");
    value.dataset.value = "";
    value.textContent = "Value";
    label.append(document.createElement("span"));
    value.append(document.createElement("span"));
    list.append(label, value);
    document.body.append(list);
    Object.defineProperty(list, "clientWidth", { value: 400, configurable: true });
    label.getBoundingClientRect = () => rect(80);
    let natural = 300;
    let minimum = 200;
    value.getBoundingClientRect = () => {
      if (value.style.width === "max-content") return rect(natural);
      if (value.style.width === "min-content") return rect(minimum);
      return rect(natural);
    };
    vi.spyOn(window, "getComputedStyle").mockImplementation((element) => {
      if (element === list) {
        return {
          paddingLeft: "0px",
          paddingRight: "0px",
          columnGap: "24px",
        } as CSSStyleDeclaration;
      }
      return { maxWidth: "160px" } as CSSStyleDeclaration;
    });
    const enabled = ref(true);
    const listRef = ref<HTMLElement | null>(list);
    const Host = defineComponent({
      setup() {
        useLabelValueFit(listRef, () => enabled.value, PARTS);
        return () => h("div");
      },
    });
    const wrapper = mount(Host);

    expect(list.hasAttribute("data-stacked")).toBe(true);
    expect(label.style.width).toBe("120px");
    expect(label.style.whiteSpace).toBe("pre");

    natural = 270;
    resizeCallbacks.at(-1)?.();
    expect(list.hasAttribute("data-stacked")).toBe(false);

    natural = 500;
    minimum = 300;
    mutationCallbacks.at(-1)?.();
    expect(list.hasAttribute("data-stacked")).toBe(true);

    minimum = 200;
    resizeCallbacks.at(-1)?.();
    expect(list.hasAttribute("data-stacked")).toBe(false);

    enabled.value = false;
    void nextTick();
    expect(list.hasAttribute("data-stacked")).toBe(false);
    wrapper.unmount();
  });

  it("attaches only while enabled and detaches pending work on unmount", async () => {
    const disconnect = vi.fn();
    const observe = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = observe;
        unobserve() {}
        disconnect = disconnect;
      },
    );
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const list = document.createElement("dl");
    list.getBoundingClientRect = () => rect(400);
    Object.defineProperty(list, "clientWidth", { value: 400, configurable: true });
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      paddingLeft: "0px",
      paddingRight: "0px",
      columnGap: "0px",
    } as CSSStyleDeclaration);
    const enabled = ref(false);
    const listRef = ref<HTMLElement | null>(list);
    const Host = defineComponent({
      setup() {
        useLabelValueFit(listRef, () => enabled.value, PARTS);
        return () => h("div");
      },
    });
    const wrapper = mount(Host);
    expect(observe).not.toHaveBeenCalled();

    enabled.value = true;
    await nextTick();
    expect(observe).toHaveBeenCalledWith(list);
    expect(list.hasAttribute("data-stacked")).toBe(false);

    wrapper.unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
