import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Ellipsis from "./Ellipsis.vue";
import EllipsisToggle from "./EllipsisToggle.vue";
import TooltipProvider from "../tooltip/TooltipProvider.vue";

const rect = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

const geometry = {
  text: rect(0, 0, 100, 20),
  content: [rect(0, 0, 100, 10)],
};

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  callback: ResizeObserverCallback;
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }
  notify(target: Element) {
    this.callback([{ target } as ResizeObserverEntry], this as unknown as ResizeObserver);
  }
}

const frames: FrameRequestCallback[] = [];

const flushFrames = () => {
  const pending = frames.splice(0);
  for (const frame of pending) frame(0);
};

let originalGetComputedStyle: typeof window.getComputedStyle;
const mounted: Array<{ unmount: () => void }> = [];

beforeEach(() => {
  geometry.text = rect(0, 0, 100, 20);
  geometry.content = [rect(0, 0, 100, 10)];
  frames.length = 0;
  document.body.innerHTML = "";
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
      takeRecords = () => [];
    },
  );
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  originalGetComputedStyle = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    if (element.getAttribute("data-slot") === "ellipsis-text") {
      return {
        borderLeftWidth: "0px",
        paddingLeft: "0px",
        borderRightWidth: "0px",
        paddingRight: "0px",
        borderTopWidth: "0px",
        paddingTop: "0px",
        borderBottomWidth: "0px",
        paddingBottom: "0px",
      } as CSSStyleDeclaration;
    }
    return originalGetComputedStyle(element, pseudo);
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.getAttribute("data-slot") === "ellipsis-text") return geometry.text;
    return rect(0, 0, 0, 0);
  });
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.getAttribute("data-slot") === "ellipsis-content") {
      return geometry.content as unknown as DOMRectList;
    }
    return [] as unknown as DOMRectList;
  });
});

afterEach(async () => {
  for (let pass = 0; pass < 3 && frames.length > 0; pass += 1) {
    flushFrames();
    await nextTick();
  }
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const overflow = () => {
  geometry.content = [rect(0, 0, 120, 10)];
};

type Slot = () => unknown;

function mountEllipsis({
  props = {},
  content = () => "Long text",
  after,
}: {
  props?: Record<string, unknown>;
  content?: Slot;
  after?: Slot;
} = {}) {
  const wrapper = mount(TooltipProvider, {
    attachTo: document.body,
    props: { delayDuration: 0 },
    slots: {
      default: () => h(Ellipsis, props, after ? { default: content, after } : { default: content }),
    },
  });
  mounted.push(wrapper);
  return wrapper;
}

async function measure(wrapper: ReturnType<typeof mountEllipsis>, overflowing = true) {
  if (overflowing) overflow();
  await nextTick();
  flushFrames();
  await nextTick();
  const observer = FakeResizeObserver.instances[0];
  const text = wrapper.find('[data-slot="ellipsis-text"]').element;
  observer?.notify(text);
  flushFrames();
  await nextTick();
}

describe("Ellipsis measured behavior", () => {
  it("reveals truncation and becomes an expandable button after measuring", async () => {
    const onExpandedChange = vi.fn();
    const wrapper = mountEllipsis({
      props: { expandOnClick: true, tooltip: false, lines: 1, onExpandedChange },
    });
    await measure(wrapper);
    const text = wrapper.find('[data-slot="ellipsis-text"]');
    expect(text.attributes("data-truncated")).toBe("");
    expect(text.attributes("role")).toBe("button");
    expect(text.attributes("tabindex")).toBe("0");
    expect(text.attributes("aria-expanded")).toBe("false");

    await text.trigger("click");
    expect(text.attributes("aria-expanded")).toBe("true");
    expect(text.attributes("data-truncated")).toBeUndefined();
    expect(onExpandedChange).toHaveBeenCalledWith(true);
  });

  it("toggles from Enter and Space on the text itself only", async () => {
    const wrapper = mountEllipsis({
      props: { expandOnClick: true, tooltip: false },
    });
    await measure(wrapper);
    const text = wrapper.find('[data-slot="ellipsis-text"]');

    await text.trigger("keydown", { key: "Enter" });
    expect(text.attributes("aria-expanded")).toBe("true");
    await text.trigger("keydown", { key: " " });
    expect(text.attributes("aria-expanded")).toBe("false");
    await text.trigger("keydown", { key: "Tab" });
    expect(text.attributes("aria-expanded")).toBe("false");

    const content = wrapper.find('[data-slot="ellipsis-content"]');
    await content.trigger("keydown", { key: "Enter" });
    expect(text.attributes("aria-expanded")).toBe("false");
  });

  it("does not collapse when the text has an active selection", async () => {
    const wrapper = mountEllipsis({
      props: { expandOnClick: true, tooltip: false },
    });
    await measure(wrapper);
    const text = wrapper.find('[data-slot="ellipsis-text"]');
    const content = wrapper.find('[data-slot="ellipsis-content"]').element;
    vi.spyOn(window, "getSelection").mockReturnValue({
      isCollapsed: false,
      anchorNode: content.firstChild,
    } as unknown as Selection);

    await text.trigger("click");
    expect(text.attributes("aria-expanded")).toBe("false");
  });

  it("never becomes a button when its content holds an interactive element", async () => {
    const wrapper = mountEllipsis({
      props: { expandOnClick: true, tooltip: false },
      content: () => h("a", { href: "#more" }, "Long text"),
    });
    await measure(wrapper);
    const text = wrapper.find('[data-slot="ellipsis-text"]');
    expect(text.attributes("role")).toBeUndefined();
    expect(text.attributes("tabindex")).toBeUndefined();
  });

  it("keeps the after control hidden and inert until the text is cut", async () => {
    const wrapper = mountEllipsis({
      props: { lines: 2, tooltip: false },
      after: () => h(EllipsisToggle, null, () => "More"),
    });
    await measure(wrapper, false);
    const after = wrapper.find('[data-slot="ellipsis-after"]');
    expect(after.attributes("data-hidden")).toBe("");
    expect(after.attributes("inert")).toBe("true");

    await measure(wrapper, true);
    expect(after.attributes("data-hidden")).toBeUndefined();
    expect(after.attributes("inert")).toBeUndefined();
    const toggle = wrapper.find("[data-slot='text-link']");
    expect(toggle.attributes("aria-expanded")).toBe("false");

    await after.trigger("pointerenter");
    await after.trigger("pointerleave");
    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("true");
  });

  it("honours a controlled expanded state without flipping it locally", async () => {
    const wrapper = mountEllipsis({
      props: { lines: 1, tooltip: false, expanded: true },
      content: () => "Long text",
    });
    await measure(wrapper, true);
    const text = wrapper.find('[data-slot="ellipsis-text"]');
    expect(text.attributes("data-truncated")).toBeUndefined();
    expect(text.attributes("aria-expanded")).toBeUndefined();
  });

  it("opens the tooltip on focus only when the text is truncated", async () => {
    const wrapper = mountEllipsis({ props: { tooltip: "Full text" } });
    await measure(wrapper);
    const text = wrapper.find('[data-slot="ellipsis-text"]');
    await text.trigger("focus");
    await nextTick();
    expect(document.body.querySelector("[data-slot=tooltip-content]")?.textContent).toContain(
      "Full text",
    );
  });

  it("does not open a tooltip on touch screens", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        media: "(hover: none), (pointer: coarse)",
      })),
    );
    const wrapper = mountEllipsis({ props: { tooltip: "Full text" } });
    await measure(wrapper);
    const text = wrapper.find('[data-slot="ellipsis-text"]');
    await text.trigger("focus");
    await nextTick();
    expect(document.body.querySelector("[data-slot=tooltip-content]")).toBeNull();
  });
});
