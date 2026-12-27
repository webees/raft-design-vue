import { defineComponent, h, nextTick, ref } from "vue";
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useInboxItemMarksRoom } from "./inbox-item-marks-room";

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

  trigger(width: number) {
    this.callback(
      [
        {
          borderBoxSize: [{ blockSize: 0, inlineSize: width }],
          contentRect: { width },
        } as unknown as ResizeObserverEntry,
      ],
      this as unknown as ResizeObserver,
    );
  }
}

class FakeMutationObserver {
  static instances: FakeMutationObserver[] = [];

  observe = vi.fn();
  disconnect = vi.fn();
  callback: MutationCallback;

  constructor(callback: MutationCallback) {
    this.callback = callback;
    FakeMutationObserver.instances.push(this);
  }

  trigger() {
    this.callback([], this as unknown as MutationObserver);
  }
}

const mountLine = () => {
  const line = ref<HTMLElement | null>(null);
  const Host = defineComponent({
    setup() {
      useInboxItemMarksRoom(line);
      return () =>
        h("div", { ref: line, class: "line" }, [
          h("span", { "data-slot": "inbox-item-marks", class: "marks" }),
        ]);
    },
  });
  return { wrapper: mount(Host, { attachTo: document.body }), line };
};

describe("inbox item marks room", () => {
  beforeEach(() => {
    FakeResizeObserver.instances = [];
    FakeMutationObserver.instances = [];
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    vi.stubGlobal("MutationObserver", FakeMutationObserver);
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("writes the marks width plus the column gap and clears it on cleanup", async () => {
    const { wrapper, line } = mountLine();
    await nextTick();
    await nextTick();

    const element = line.value!;
    const marks = wrapper.find(".marks").element;
    const resize = FakeResizeObserver.instances[0]!;
    const mutations = FakeMutationObserver.instances[0]!;
    element.style.columnGap = "8px";
    mutations.observe.mockClear();
    element.style.removeProperty("--inbox-item-marks-room");

    resize.trigger(40);
    expect(element.style.getPropertyValue("--inbox-item-marks-room")).toBe("48px");

    const setProperty = vi.spyOn(element.style, "setProperty");
    resize.trigger(40);
    expect(setProperty).not.toHaveBeenCalled();

    resize.trigger(0);
    expect(element.style.getPropertyValue("--inbox-item-marks-room")).toBe("0px");

    resize.trigger(32);
    expect(element.style.getPropertyValue("--inbox-item-marks-room")).toBe("40px");

    marks.remove();
    mutations.trigger();
    expect(resize.unobserve).toHaveBeenCalledWith(marks);
    expect(element.style.getPropertyValue("--inbox-item-marks-room")).toBe("0px");

    wrapper.unmount();
    expect(mutations.disconnect).toHaveBeenCalled();
    expect(resize.disconnect).toHaveBeenCalled();
    expect(element.style.getPropertyValue("--inbox-item-marks-room")).toBe("");
  });

  it("lets a newly added marks element replace the previous marks node", async () => {
    const { wrapper, line } = mountLine();
    await nextTick();
    await nextTick();
    const element = line.value!;
    const first = wrapper.find(".marks").element;
    const mutations = FakeMutationObserver.instances[0]!;

    first.remove();
    mutations.trigger();
    const second = document.createElement("span");
    second.dataset.slot = "inbox-item-marks";
    element.append(second);
    mutations.trigger();

    const resize = FakeResizeObserver.instances[0]!;
    expect(resize.unobserve).toHaveBeenCalledWith(first);
    expect(resize.observe).toHaveBeenLastCalledWith(second);
    wrapper.unmount();
  });

  it("does nothing when the window has no ResizeObserver", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const { wrapper, line } = mountLine();
    await nextTick();
    await nextTick();

    expect(line.value?.style.getPropertyValue("--inbox-item-marks-room")).toBe("");
    expect(FakeMutationObserver.instances).toHaveLength(0);
    wrapper.unmount();
  });
});
