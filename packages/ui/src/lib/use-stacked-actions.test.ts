import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useStackedActions } from "./use-stacked-actions";

const box = (left: number, right: number, top = 0, bottom = 20): DOMRect =>
  ({
    x: left,
    y: top,
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
    toJSON: () => ({}),
  }) as DOMRect;

function button(left: number, right: number): HTMLButtonElement {
  const element = document.createElement("button");
  element.getBoundingClientRect = () => box(left, right);
  element.getClientRects = () => [box(left, right)] as unknown as DOMRectList;
  return element;
}

describe("useStackedActions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("remeasures when inParent changes and unstacking follows the new frame", async () => {
    const resizeCallbacks: (() => void)[] = [];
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
    vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
      run(0);
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const inParent = ref(false);
    let actions!: ReturnType<typeof useStackedActions<HTMLElement>>;
    const Host = defineComponent({
      setup() {
        actions = useStackedActions<HTMLElement>({ inParent });
        return () => h("div");
      },
    });
    const wrapper = mount(Host);
    const frame = document.createElement("div");
    const row = document.createElement("div");
    frame.append(row);
    row.append(button(0, 40), button(45, 85));
    document.body.append(frame);
    frame.getBoundingClientRect = () => box(0, 200);
    row.getBoundingClientRect = () => box(0, 40);

    actions.rowRef(row);
    await nextTick();
    expect(actions.stacked.value).toBe(true);

    inParent.value = true;
    await nextTick();
    expect(actions.stacked.value).toBe(false);

    row.firstElementChild!.getBoundingClientRect = () => box(0, 240);
    row.firstElementChild!.getClientRects = () => [box(0, 240)] as unknown as DOMRectList;
    resizeCallbacks.at(-1)?.();
    expect(actions.stacked.value).toBe(true);

    actions.rowRef(document.createTextNode("not an element"));
    await nextTick();
    expect(actions.row.value).toBeNull();
    wrapper.unmount();
  });

  it("uses the element's own window observers", async () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    const view = frame.contentWindow!;
    const resizeObserve = vi.fn();
    (view as Window & { ResizeObserver: typeof ResizeObserver }).ResizeObserver = class {
      observe = resizeObserve;
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    view.requestAnimationFrame = (run: FrameRequestCallback) => {
      run(0);
      return 1;
    };
    view.cancelAnimationFrame = () => {};
    let actions!: ReturnType<typeof useStackedActions<HTMLElement>>;
    const Host = defineComponent({
      setup() {
        actions = useStackedActions<HTMLElement>();
        return () => h("div");
      },
    });
    const wrapper = mount(Host);
    const doc = frame.contentDocument!;
    const row = doc.createElement("div");
    row.getBoundingClientRect = () => box(0, 100);
    row.append(button(0, 60), button(65, 130));
    doc.body.append(row);

    actions.rowRef(row);
    await nextTick();
    expect(actions.stacked.value).toBe(true);
    expect(resizeObserve).toHaveBeenCalledWith(row);
    expect(resizeObserve).toHaveBeenCalledWith(row.children[0]);
    wrapper.unmount();
  });
});
