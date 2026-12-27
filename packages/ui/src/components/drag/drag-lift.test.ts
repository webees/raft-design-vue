import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { computed, defineComponent, nextTick, ref, type PropType } from "vue";

import Draggable from "./Draggable.vue";
import DragLift from "./DragLift.vue";
import DragRefusalHint from "./DragRefusalHint.vue";
import DragRemeasure from "./DragRemeasure.vue";
import DragScope from "./DragScope.vue";
import { PortalContainerProvider } from "../../lib/portal-container";
import {
  autoScrollAt,
  cancelDrag,
  dragPointer,
  DRAG_SIBLING_TRANSITION,
  keepGrabInside,
  resetDragPointer,
  setDragPointer,
  trackDragPointer,
  useDragSiblingTransition,
} from "./drag-lift";

const Host = defineComponent({
  components: { Draggable, DragLift, DragScope },
  template: `
    <DragScope>
      <Draggable id="a"><span>Item A</span></Draggable>
      <DragLift v-slot="{ active }">
        <span v-if="active" data-test="lifted">{{ active.id }}</span>
      </DragLift>
    </DragScope>
  `,
});

const lifted = () => document.querySelector('[data-test="lifted"]');

const PortalHost = defineComponent({
  components: {
    Draggable,
    DragLift,
    DragRefusalHint,
    DragRemeasure,
    DragScope,
    PortalContainerProvider,
  },
  props: { container: { type: Object as PropType<HTMLElement>, required: true } },
  setup() {
    return { version: ref(0) };
  },
  template: `
    <PortalContainerProvider :container="container">
      <DragScope>
        <Draggable id="a"><span>Item A</span></Draggable>
        <DragRemeasure :version="version" />
        <DragLift v-slot="{ active }">
          <span v-if="active" data-test="lifted">{{ active.id }}</span>
        </DragLift>
        <DragRefusalHint message="Not here" />
      </DragScope>
    </PortalContainerProvider>
  `,
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-dragging");
  resetDragPointer();
});

describe("DragLift", () => {
  it("drives a keyboard drag through arrows, Escape and Space", async () => {
    const wrapper = mount(Host, { attachTo: document.body });
    const draggable = wrapper.get("[data-drag-draggable]");

    await draggable.trigger("keydown", { code: "ArrowRight" });
    expect(draggable.attributes("data-dragging")).toBeUndefined();

    await draggable.trigger("keydown", { code: "Space" });
    expect(draggable.attributes("data-dragging")).toBeDefined();

    await draggable.trigger("keydown", { code: "ArrowRight" });
    expect(draggable.attributes("data-dragging")).toBeDefined();

    await draggable.trigger("keydown", { code: "Escape" });
    await nextTick();
    expect(draggable.attributes("data-dragging")).toBeUndefined();

    await draggable.trigger("keydown", { code: "Space" });
    expect(draggable.attributes("data-dragging")).toBeDefined();
    await draggable.trigger("keydown", { code: "Space" });
    await nextTick();
    expect(draggable.attributes("data-dragging")).toBeUndefined();
    wrapper.unmount();
  });

  it("ignores pointer and keyboard activation without a drag scope", async () => {
    const wrapper = mount(Draggable, {
      props: { id: "solo" },
      slots: { default: () => "Solo" },
    });
    const draggable = wrapper.get("[data-drag-draggable]");

    await draggable.trigger("pointerdown");
    await draggable.trigger("keydown", { code: "Space" });
    await draggable.trigger("keydown", { code: "ArrowRight" });
    await draggable.trigger("keydown", { code: "Escape" });
    expect(draggable.attributes("data-dragging")).toBeUndefined();
  });

  it("keeps the overlay content alive while the drop glides home", async () => {
    vi.useFakeTimers();
    const wrapper = mount(Host, { attachTo: document.body });
    const draggable = wrapper.get("[data-drag-draggable]");

    await draggable.trigger("keydown", { code: "Space" });
    expect(lifted()).not.toBeNull();

    await draggable.trigger("keydown", { code: "Space" });
    await nextTick();
    expect(lifted()).not.toBeNull();

    await vi.advanceTimersByTimeAsync(200);
    await nextTick();
    expect(lifted()).toBeNull();
    wrapper.unmount();
  });

  it("uses the provided portal container and remeasures without cancelling the drag", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const wrapper = mount(PortalHost, {
      attachTo: document.body,
      props: { container },
    });
    const draggable = wrapper.get("[data-drag-draggable]");

    await draggable.trigger("keydown", { code: "Space" });
    await nextTick();
    expect(container.querySelector('[data-test="lifted"]')).not.toBeNull();
    expect(container.querySelector("[data-slot=drag-refusal-hint]")).not.toBeNull();

    wrapper.vm.version += 1;
    await nextTick();
    expect(lifted()).not.toBeNull();

    await draggable.trigger("keydown", { code: "Space" });
    wrapper.unmount();
  });
});

const box = (top: number, left: number, width: number, height: number) =>
  ({
    top,
    left,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

const mockDocument = (
  element: Element | null,
  scrollingElement: Element = document.documentElement,
) =>
  ({
    nodeType: 9,
    defaultView: window,
    documentElement: document.documentElement,
    body: document.body,
    scrollingElement,
    elementFromPoint: () => element,
  }) as unknown as Document;

const scrollableElement = (
  rect: DOMRect,
  options: {
    clientHeight: number;
    clientWidth?: number;
    scrollHeight: number;
    scrollLeft?: number;
    scrollTop: number;
    scrollWidth?: number;
  },
) => {
  const element = document.createElement("div");
  element.style.overflowX = "auto";
  element.style.overflowY = "auto";
  element.getBoundingClientRect = () => rect;
  element.scrollBy = vi.fn();
  for (const [key, value] of Object.entries(options)) {
    Object.defineProperty(element, key, { configurable: true, value });
  }
  return element;
};

describe("drag helper behavior", () => {
  it("tracks pointer and touch locations without recording an empty touch event", () => {
    expect(dragPointer()).toBeNull();
    setDragPointer(12, 34);
    expect(dragPointer()).toEqual({ x: 12, y: 34 });
    resetDragPointer();
    trackDragPointer(new MouseEvent("pointermove", { clientX: 7, clientY: 8 }) as PointerEvent);
    expect(dragPointer()).toEqual({ x: 7, y: 8 });
    const touch = new Event("touchmove") as TouchEvent;
    Object.defineProperty(touch, "touches", { value: [{ clientX: 20, clientY: 30 }] });
    trackDragPointer(touch);
    expect(dragPointer()).toEqual({ x: 20, y: 30 });
    const emptyTouch = new Event("touchmove") as TouchEvent;
    Object.defineProperty(emptyTouch, "touches", { value: [] });
    trackDragPointer(emptyTouch);
    expect(dragPointer()).toEqual({ x: 20, y: 30 });
    resetDragPointer();
    expect(dragPointer()).toBeNull();
  });

  it("keeps the grabbed edge within the compact proxy for pointer and touch activators", () => {
    const modifier = keepGrabInside(200, 20);
    const transform = { x: 5, y: 9 };
    const rect = { left: 100, top: 0, width: 100, height: 40 };
    expect(modifier({ transform, activeNodeRect: null, activatorEvent: null })).toBe(transform);
    expect(modifier({ transform, activeNodeRect: rect, activatorEvent: null })).toBe(transform);
    expect(
      modifier({
        transform,
        activeNodeRect: rect,
        activatorEvent: new Event("pointerdown"),
      }),
    ).toBe(transform);
    expect(
      modifier({
        transform,
        activeNodeRect: rect,
        activatorEvent: new MouseEvent("pointerdown", { clientX: 150, clientY: 0 }),
      }),
    ).toBe(transform);
    expect(
      modifier({
        transform,
        activeNodeRect: rect,
        activatorEvent: new MouseEvent("pointerdown", { clientX: 300, clientY: 0 }),
      }),
    ).toEqual({ x: 25, y: 9 });
    const touch = new Event("touchstart") as TouchEvent;
    Object.defineProperty(touch, "touches", { value: [{ clientX: 310, clientY: 0 }] });
    expect(modifier({ transform, activeNodeRect: rect, activatorEvent: touch })).toEqual({
      x: 35,
      y: 9,
    });
    const fallbackTouch = new Event("touchstart") as TouchEvent;
    Object.defineProperty(fallbackTouch, "touches", { value: [] });
    Object.defineProperty(fallbackTouch, "changedTouches", {
      value: [{ clientX: 180, clientY: 0 }],
    });
    expect(modifier({ transform, activeNodeRect: rect, activatorEvent: fallbackTouch })).toBe(
      transform,
    );
  });

  it("cancels the active sensor through the owner window resize path", () => {
    const target = new EventTarget();
    const listener = vi.fn();
    target.addEventListener("resize", listener);
    cancelDrag(target as unknown as Window & typeof globalThis);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("continues to an ancestor or the page when the nearest scroll container cannot move", () => {
    const inner = scrollableElement(box(60, 0, 100, 100), {
      clientHeight: 100,
      scrollHeight: 300,
      scrollTop: 199,
    });
    const outer = scrollableElement(box(70, 0, 100, 200), {
      clientHeight: 200,
      scrollHeight: 400,
      scrollTop: 20,
    });
    inner.append(outer);
    const parent = document.createElement("div");
    parent.append(inner);
    document.body.append(parent);

    expect(getComputedStyle(outer).overflowY).toBe("auto");
    expect(outer.scrollHeight).toBe(400);
    expect(outer.clientHeight).toBe(200);
    autoScrollAt(90, 95, mockDocument(outer));
    expect(outer.scrollBy).toHaveBeenCalledWith(0, -4);
  });

  it("scrolls nested horizontal containers and falls back to the page", () => {
    const scroller = scrollableElement(box(0, 60, 100, 100), {
      clientHeight: 100,
      clientWidth: 100,
      scrollHeight: 100,
      scrollLeft: 100,
      scrollTop: 0,
      scrollWidth: 300,
    });
    expect(getComputedStyle(scroller).overflowX).toBe("auto");
    expect(scroller.scrollWidth).toBe(300);
    expect(scroller.clientWidth).toBe(100);
    autoScrollAt(65, 50, mockDocument(scroller));
    expect(scroller.scrollBy).toHaveBeenCalledWith(-13, 0);

    const page = scrollableElement(box(0, 0, 0, 0), {
      clientHeight: 600,
      scrollHeight: 1200,
      scrollTop: 20,
    });
    vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    autoScrollAt(0, 10, mockDocument(null, page));
    expect(window.scrollBy).toHaveBeenCalledWith(0, -11);
  });

  it("uses the ambient window and default inset, and tolerates a missing document", () => {
    const listener = vi.fn();
    window.addEventListener("resize", listener);
    cancelDrag();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("resize", listener);
    const ambient = window;
    vi.stubGlobal("window", undefined);
    expect(() => cancelDrag()).not.toThrow();
    vi.stubGlobal("window", ambient);

    const modifier = keepGrabInside(200);
    const rect = { left: 100, top: 0, width: 100, height: 40 };
    expect(
      modifier({
        transform: { x: 5, y: 9 },
        activeNodeRect: rect,
        activatorEvent: new MouseEvent("pointerdown", { clientX: 310, clientY: 0 }),
      }),
    ).toEqual({ x: 35, y: 9 });

    const html = document;
    const originalElementFromPoint = html.elementFromPoint;
    Object.defineProperty(html, "elementFromPoint", { configurable: true, value: () => null });
    try {
      vi.spyOn(window, "scrollBy").mockImplementation(() => {});
      expect(() => autoScrollAt(0, 0)).not.toThrow();
      vi.stubGlobal("document", undefined);
      expect(() => autoScrollAt(0, 0)).not.toThrow();
    } finally {
      vi.stubGlobal("document", html);
      if (originalElementFromPoint) {
        Object.defineProperty(html, "elementFromPoint", {
          configurable: true,
          value: originalElementFromPoint,
        });
      } else {
        delete (html as { elementFromPoint?: unknown }).elementFromPoint;
      }
    }
  });

  it("scrolls the bottom edge and falls back when scrollingElement is null", () => {
    const bottom = scrollableElement(box(0, 0, 100, 100), {
      clientHeight: 100,
      scrollHeight: 300,
      scrollTop: 0,
    });
    autoScrollAt(0, 95, mockDocument(bottom));
    expect(bottom.scrollBy).toHaveBeenCalledWith(0, 13);

    const atBottom = scrollableElement(box(0, 0, 100, 100), {
      clientHeight: 100,
      scrollHeight: 300,
      scrollTop: 199,
    });
    autoScrollAt(0, 95, mockDocument(atBottom));
    expect(atBottom.scrollBy).not.toHaveBeenCalled();

    const top = scrollableElement(box(0, 0, 100, 100), {
      clientHeight: 100,
      scrollHeight: 300,
      scrollTop: 10,
    });
    autoScrollAt(0, 2, mockDocument(top));
    expect(top.scrollBy).toHaveBeenCalledWith(0, -15);

    const page = { scrollTop: 10, scrollHeight: 2000 };
    const custom = {
      nodeType: 9,
      defaultView: window,
      documentElement: page,
      body: null,
      scrollingElement: null,
      elementFromPoint: () => null,
    } as unknown as Document;
    vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    autoScrollAt(0, 750, custom);
    expect(window.scrollBy).toHaveBeenCalledWith(0, 7);
  });
});

describe("useDragSiblingTransition", () => {
  it("returns the transition and follows reduced-motion changes only inside a component", async () => {
    expect(useDragSiblingTransition().value).toBe(DRAG_SIBLING_TRANSITION);
    let listener: (() => void) | undefined;
    const query = {
      matches: false,
      addEventListener: vi.fn((_: string, next: () => void) => {
        listener = next;
      }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => query),
    );
    const wrapper = mount(
      defineComponent({
        setup() {
          const transition = useDragSiblingTransition();
          return { transition: computed(() => transition.value !== null) };
        },
        template: `<span data-test="transition">{{ transition }}</span>`,
      }),
    );
    expect(wrapper.get('[data-test="transition"]').text()).toBe("true");
    query.matches = true;
    listener?.();
    await nextTick();
    expect(wrapper.text()).toBe("false");
    wrapper.unmount();
    expect(query.removeEventListener).toHaveBeenCalledWith("change", expect.any(Function));
  });
});
