import { mount } from "@vue/test-utils";
import { defineComponent, h, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { readOverflowEdge, useOverflowEdges } from "./overflow-edges";

function strip(left = 0, width = 300, client = 100): HTMLElement {
  const element = document.createElement("div");
  Object.defineProperties(element, {
    scrollWidth: { value: width, configurable: true },
    clientWidth: { value: client, configurable: true },
    scrollLeft: { value: left, writable: true, configurable: true },
  });
  return element;
}

describe("readOverflowEdge", () => {
  it("reports logical inline edges across LTR and RTL scroll positions", () => {
    expect(readOverflowEdge(strip(0, 100, 100))).toBeNull();
    expect(readOverflowEdge(strip(0))).toBe("end");
    expect(readOverflowEdge(strip(61))).toBe("both");
    expect(readOverflowEdge(strip(200))).toBe("start");
    expect(readOverflowEdge(strip(-200))).toBe("start");
    expect(readOverflowEdge(strip(-100))).toBe("both");
    expect(readOverflowEdge(strip(-1))).toBe("end");
  });
});

describe("useOverflowEdges", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("tracks overflow, contents, wheel routing and cleanup", () => {
    const disconnectResize = vi.fn();
    const disconnectMutation = vi.fn();
    const observeResize = vi.fn();
    const observeMutation = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor() {
          this.disconnect = disconnectResize;
          this.observe = observeResize;
        }
        disconnect: () => void;
        observe: () => void;
        unobserve() {}
      },
    );
    vi.stubGlobal(
      "MutationObserver",
      class {
        constructor() {
          this.disconnect = disconnectMutation;
          this.observe = observeMutation;
        }
        disconnect: () => void;
        observe: () => void;
        takeRecords() {
          return [];
        }
      },
    );
    const onChange = vi.fn();
    const keyboard = ref(false);
    let attach!: (element: HTMLElement | null) => void;
    const Host = defineComponent({
      setup() {
        attach = useOverflowEdges({ onChange, wheel: keyboard });
        return () => h("div");
      },
    });
    const wrapper = mount(Host);
    const element = strip(0);
    const child = document.createElement("span");
    element.append(child);

    attach(element);
    expect(element.dataset.overflow).toBe("end");
    expect(onChange).toHaveBeenCalledWith(element);
    expect(observeResize).toHaveBeenCalledWith(element);
    expect(observeResize).toHaveBeenCalledWith(child);
    expect(observeMutation).toHaveBeenCalledWith(element, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["data-active", "hidden"],
    });

    element.scrollLeft = 60;
    element.dispatchEvent(new Event("scroll"));
    expect(element.dataset.overflow).toBe("both");
    const wheel = new WheelEvent("wheel", { deltaY: 30, cancelable: true });
    element.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(false);

    keyboard.value = true;
    attach(element);
    const routed = new WheelEvent("wheel", { deltaY: 30, cancelable: true });
    element.dispatchEvent(routed);
    expect(routed.defaultPrevented).toBe(true);
    expect(element.scrollLeft).toBe(90);

    attach(null);
    expect(element.hasAttribute("data-overflow")).toBe(false);
    expect(disconnectResize).toHaveBeenCalled();
    expect(disconnectMutation).toHaveBeenCalled();
    wrapper.unmount();
  });

  it("reads edges from an iframe element using that window's observers", () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    const foreignWindow = frame.contentWindow!;
    const resizeObserve = vi.fn();
    (foreignWindow as Window & { ResizeObserver: typeof ResizeObserver }).ResizeObserver = class {
      observe = resizeObserve;
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    const element = strip(0);
    Object.defineProperty(element, "ownerDocument", {
      value: frame.contentDocument,
    });
    let attach!: (element: HTMLElement | null) => void;
    const Host = defineComponent({
      setup() {
        attach = useOverflowEdges();
        return () => h("div");
      },
    });
    const wrapper = mount(Host);

    attach(element);
    expect(resizeObserve).toHaveBeenCalledWith(element);
    attach(null);
    wrapper.unmount();
  });

  it("degrades without observers, respects enabled and routes only vertical RTL wheel deltas", () => {
    const enabled = ref(true);
    let attach!: (element: HTMLElement | null) => void;
    const Host = defineComponent({
      setup() {
        attach = useOverflowEdges({
          enabled,
          wheel: true,
          onChange: (element) => element.setAttribute("data-changed", ""),
        });
        return () => h("div");
      },
    });
    const wrapper = mount(Host);
    const element = strip(0, 100, 100);
    Object.defineProperty(element, "ownerDocument", {
      value: {
        defaultView: {
          ResizeObserver: undefined,
          MutationObserver: undefined,
          getComputedStyle: () => ({ direction: "rtl" }),
        },
      },
    });
    attach(element);
    expect(element.getAttribute("data-overflow")).toBeNull();
    Object.defineProperties(element, {
      scrollWidth: { value: 300, configurable: true },
      clientWidth: { value: 100, configurable: true },
      scrollLeft: { value: 120, writable: true, configurable: true },
    });
    attach(element);
    expect(element.getAttribute("data-overflow")).toBe("both");
    expect(element.hasAttribute("data-changed")).toBe(true);

    const horizontal = new WheelEvent("wheel", { deltaY: 0, deltaX: 20, cancelable: true });
    element.dispatchEvent(horizontal);
    expect(horizontal.defaultPrevented).toBe(false);
    const vertical = new WheelEvent("wheel", { deltaY: 30, cancelable: true });
    element.dispatchEvent(vertical);
    expect(vertical.defaultPrevented).toBe(true);
    expect(element.scrollLeft).toBe(90);

    enabled.value = false;
    attach(element);
    expect(element.hasAttribute("data-overflow")).toBe(false);
    attach(null);
    wrapper.unmount();
  });
});
