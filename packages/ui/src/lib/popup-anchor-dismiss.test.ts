import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  providePopupAnchorClose,
  usePopupAnchorDismiss,
  type PopupAnchorDismissMode,
} from "./popup-anchor-dismiss";
import type { PopupAnchor } from "./popup-boundary";

const box = (left: number, top: number, width: number, height: number): DOMRect =>
  ({
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({}),
  }) as DOMRect;

function setViewport(doc: Document, width: number, height: number) {
  Object.defineProperty(doc.documentElement, "clientWidth", {
    value: width,
    configurable: true,
  });
  Object.defineProperty(doc.documentElement, "clientHeight", {
    value: height,
    configurable: true,
  });
}

function setup(mode: PopupAnchorDismissMode, anchor: PopupAnchor = null) {
  let setPositioner!: (value: unknown) => void;
  const anchorRef = ref<PopupAnchor>(anchor);
  const close = vi.fn();
  const outside = vi.fn();
  const Child = defineComponent({
    setup() {
      setPositioner = usePopupAnchorDismiss(() => anchorRef.value, mode);
      return () => h("div");
    },
  });
  const Host = defineComponent({
    setup() {
      providePopupAnchorClose(close, { closeAsOutsidePress: outside });
      return () => h(Child);
    },
  });
  const wrapper = mount(Host);
  return {
    wrapper,
    anchorRef,
    close,
    outside,
    setPositioner,
    async attach(element: Element) {
      setPositioner(element);
      await nextTick();
    },
  };
}

describe("usePopupAnchorDismiss", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(document.documentElement, "clientWidth");
    Reflect.deleteProperty(document.documentElement, "clientHeight");
    for (const child of Array.from(document.documentElement.children)) {
      if (child !== document.body) child.remove();
    }
    document.body.replaceChildren();
  });

  it("marks a clipped anchor and closes on-hidden only once", async () => {
    vi.useFakeTimers();
    setViewport(document, 800, 600);
    const anchor = document.createElement("button");
    const positioner = document.createElement("div");
    positioner.dataset.open = "";
    document.documentElement.append(anchor);
    document.body.append(positioner);
    let bounds = box(10, 10, 40, 20);
    anchor.getBoundingClientRect = () => bounds;
    const state = setup("close-on-hidden", anchor);

    await state.attach(positioner);
    expect(positioner.hasAttribute("data-anchor-hidden")).toBe(false);
    bounds = box(2000, 10, 40, 20);
    window.dispatchEvent(new Event("resize"));
    expect(positioner.hasAttribute("data-anchor-hidden")).toBe(true);
    expect(state.close).toHaveBeenCalledOnce();
    window.dispatchEvent(new Event("resize"));
    expect(state.close).toHaveBeenCalledOnce();
    state.wrapper.unmount();
    expect(positioner.hasAttribute("data-anchor-hidden")).toBe(false);
  });

  it("keeps tooltip-like popups open while clipped but closes when the anchor is gone", async () => {
    vi.useFakeTimers();
    setViewport(document, 800, 600);
    const anchor = document.createElement("button");
    const positioner = document.createElement("div");
    positioner.setAttribute("data-state", "open");
    document.body.append(anchor, positioner);
    let bounds = box(2000, 10, 40, 20);
    anchor.getBoundingClientRect = () => bounds;
    const state = setup("close-on-gone", anchor);
    await state.attach(positioner);
    expect(positioner.hasAttribute("data-anchor-hidden")).toBe(true);
    expect(state.close).not.toHaveBeenCalled();

    bounds = box(0, 0, 0, 0);
    window.dispatchEvent(new Event("resize"));
    expect(state.close).toHaveBeenCalledOnce();
    state.wrapper.unmount();
  });

  it("ignores dismissal without a real viewport", async () => {
    vi.useFakeTimers();
    setViewport(document, 0, 0);
    const anchor = document.createElement("button");
    const positioner = document.createElement("div");
    positioner.dataset.open = "";
    document.body.append(anchor, positioner);
    anchor.getBoundingClientRect = () => box(2000, 2000, 20, 20);
    const state = setup("close-on-hidden", anchor);
    await state.attach(positioner);
    window.dispatchEvent(new Event("resize"));
    expect(positioner.hasAttribute("data-anchor-hidden")).toBe(false);
    expect(state.close).not.toHaveBeenCalled();
    state.wrapper.unmount();
  });

  it("closes when a virtual anchor's context disconnects even with a visible rect", async () => {
    vi.useFakeTimers();
    setViewport(document, 800, 600);
    const context = document.createElement("span");
    const positioner = document.createElement("div");
    positioner.dataset.open = "";
    document.documentElement.append(context);
    document.body.append(positioner);
    const virtual = {
      contextElement: context,
      getBoundingClientRect: () => box(10, 10, 40, 20),
    };
    const state = setup("close-on-hidden", virtual);
    await state.attach(positioner);
    context.remove();
    window.dispatchEvent(new Event("resize"));
    expect(state.close).toHaveBeenCalledOnce();
    state.wrapper.unmount();
  });

  it("uses the foreign window observers, timers and listeners", async () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    const view = frame.contentWindow!;
    const doc = frame.contentDocument!;
    setViewport(doc, 400, 300);
    Object.defineProperties(view, {
      innerWidth: { value: 400, configurable: true },
      innerHeight: { value: 300, configurable: true },
    });
    const scheduled: (() => void)[] = [];
    const setTimeout = vi.fn((run: () => void) => {
      scheduled.push(run);
      return 33;
    });
    const clearTimeout = vi.fn();
    const requestAnimationFrame = vi.fn(() => 44);
    const cancelAnimationFrame = vi.fn();
    Object.assign(view, { setTimeout, clearTimeout, requestAnimationFrame, cancelAnimationFrame });
    const anchor = doc.createElement("button");
    const positioner = doc.createElement("div");
    positioner.dataset.open = "";
    doc.documentElement.append(anchor);
    doc.body.append(positioner);
    anchor.getBoundingClientRect = () => box(10, 10, 30, 20);
    const state = setup("close-on-hidden", anchor);

    await state.attach(positioner);
    expect(setTimeout).toHaveBeenCalledOnce();
    expect(positioner.hasAttribute("data-anchor-hidden")).toBe(false);
    scheduled[0]?.();
    expect(requestAnimationFrame).toHaveBeenCalledOnce();
    state.wrapper.unmount();
    expect(clearTimeout).toHaveBeenCalledWith(33);
    expect(cancelAnimationFrame).toHaveBeenCalledWith(44);
  });

  it("routes focus moving into an outside iframe through outside-press", async () => {
    vi.useFakeTimers();
    setViewport(document, 800, 600);
    const positioner = document.createElement("div");
    positioner.dataset.open = "";
    const frame = document.createElement("iframe");
    document.body.append(positioner, frame);
    vi.spyOn(document, "activeElement", "get").mockReturnValue(frame);
    const addEventListener = vi.spyOn(window, "addEventListener");
    const state = setup("close-on-hidden");
    await state.attach(positioner);
    expect(addEventListener).toHaveBeenCalledWith("blur", expect.any(Function));
    expect(document.activeElement).toBe(frame);
    const onBlur = addEventListener.mock.calls.find(([type]) => type === "blur")?.[1] as (
      event: FocusEvent,
    ) => void;
    onBlur({ target: window } as unknown as FocusEvent);
    expect(state.outside).toHaveBeenCalledOnce();
    expect(state.close).not.toHaveBeenCalled();
    state.wrapper.unmount();
  });

  it("is a no-op without a close context and when no positioner is attached", async () => {
    const close = vi.fn();
    const setPositioner = ref<((value: unknown) => void) | undefined>(undefined);
    const Child = defineComponent({
      setup() {
        setPositioner.value = usePopupAnchorDismiss(() => null, "close-on-hidden");
        return () => h("div");
      },
    });
    const wrapper = mount(Child);
    setPositioner.value?.(null);
    const element = document.createElement("div");
    element.style.display = "none";
    setPositioner.value?.(element);
    await nextTick();
    expect(close).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("tracks the reopen trigger when no explicit anchor is provided, then closes after it disconnects", async () => {
    setViewport(document, 800, 600);
    const trigger = document.createElement("button");
    trigger.setAttribute("data-popup-open", "");
    trigger.setAttribute("aria-controls", "popup-body");
    trigger.getBoundingClientRect = () => box(10, 10, 40, 20);
    const positioner = document.createElement("div");
    positioner.dataset.state = "open";
    const body = document.createElement("div");
    body.id = "popup-body";
    positioner.append(body);
    document.body.append(trigger, positioner);
    const state = setup("close-on-gone");
    await state.attach(positioner);
    trigger.getBoundingClientRect = () => box(0, 0, 0, 0);
    window.dispatchEvent(new Event("resize"));
    expect(state.close).toHaveBeenCalledOnce();
    state.wrapper.unmount();
    trigger.remove();
    positioner.remove();
  });

  it("handles disconnected and zero-sized element anchors, virtual anchors and open markers", async () => {
    setViewport(document, 800, 600);
    const anchor = document.createElement("div");
    anchor.getBoundingClientRect = () => box(20, 20, 40, 20);
    document.body.append(anchor);
    const positioner = document.createElement("div");
    positioner.setAttribute("data-open", "");
    const gone = setup("close-on-gone", anchor);
    await gone.attach(positioner);
    anchor.getBoundingClientRect = () => box(0, 0, 0, 0);
    window.dispatchEvent(new Event("scroll"));
    expect(gone.close).toHaveBeenCalledOnce();

    anchor.getBoundingClientRect = () => box(20, 20, 40, 20);
    positioner.removeAttribute("data-open");
    positioner.dataset.state = "open";
    const hidden = setup("close-on-hidden", anchor);
    await hidden.attach(positioner);
    anchor.getBoundingClientRect = () => box(1_200, 20, 40, 20);
    window.dispatchEvent(new Event("resize"));
    expect(hidden.close).toHaveBeenCalledOnce();

    const virtual = {
      getBoundingClientRect: () => box(20, 20, 40, 20),
    } as unknown as PopupAnchor;
    const virtualState = setup("close-on-hidden", virtual);
    await virtualState.attach(positioner);
    window.dispatchEvent(new Event("scroll"));
    expect(virtualState.close).not.toHaveBeenCalled();
    const noAnchor = setup("close-on-hidden");
    await noAnchor.attach(positioner);
    window.dispatchEvent(new Event("scroll"));
    expect(noAnchor.close).not.toHaveBeenCalled();
    noAnchor.wrapper.unmount();
    positioner.style.display = "none";
    window.dispatchEvent(new Event("scroll"));
    expect(positioner.hasAttribute("data-anchor-hidden")).toBe(false);
    virtualState.wrapper.unmount();
    hidden.wrapper.unmount();
    gone.wrapper.unmount();
    anchor.remove();
  });
});
