import { mount, type VueWrapper } from "@vue/test-utils";
import { cdp, userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

import "../../styles.css";
import { isChromium } from "../../test/browser-engine";
import Draggable from "./Draggable.vue";
import { keepGrabInside } from "./drag-lift";
import DragLift from "./DragLift.vue";
import DragRefusalHint from "./DragRefusalHint.vue";
import DragScope from "./DragScope.vue";
import Droppable from "./Droppable.vue";

const mounted: VueWrapper[] = [];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function mouse(type: "mousePressed" | "mouseMoved" | "mouseReleased", x: number, y: number) {
  await cdp().send("Input.dispatchMouseEvent", {
    type,
    x,
    y,
    button: "left",
    buttons: type === "mouseReleased" ? 0 : 1,
    clickCount: 1,
    pointerType: "mouse",
  });
}

async function touch(
  type: "touchStart" | "touchMove" | "touchEnd",
  x: number,
  y: number,
  fingers = 1,
) {
  await cdp().send("Input.dispatchTouchEvent", {
    type,
    touchPoints:
      type === "touchEnd"
        ? []
        : Array.from({ length: fingers }, (_, index) => ({
            x: x + index * 40,
            y,
            id: index + 1,
          })),
  });
}

function mountDrag(
  modifiers: Array<ReturnType<typeof keepGrabInside>> = [],
  showHint = false,
  options: { lift?: boolean; scopeAutoScroll?: boolean } = {},
) {
  const events = {
    cancel: vi.fn(),
    end: vi.fn(),
    start: vi.fn(),
  };
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h("div", { style: "height:2000px;width:400px" }, [
            h(
              DragScope,
              {
                autoScroll: options.scopeAutoScroll ?? false,
                onDragStart: events.start,
                onDragEnd: events.end,
                onDragCancel: events.cancel,
              },
              {
                default: () => [
                  h(
                    Draggable,
                    {
                      id: "a",
                      style: "position:fixed;left:20px;top:80px;width:120px;height:40px",
                    },
                    { default: () => "Alpha" },
                  ),
                  h(
                    Droppable,
                    {
                      id: "b",
                      style: "position:fixed;left:180px;top:80px;width:140px;height:60px",
                    },
                    { default: () => "Beta" },
                  ),
                  ...((options.lift ?? true)
                    ? [
                        h(
                          DragLift,
                          { modifiers },
                          {
                            default: (slot: { active?: { id: string } | null }) =>
                              slot.active
                                ? h(
                                    "span",
                                    { "data-testid": "lift-content" },
                                    String(slot.active.id),
                                  )
                                : null,
                          },
                        ),
                      ]
                    : []),
                  ...(showHint ? [h(DragRefusalHint, { message: "Can't move here" })] : []),
                ],
              },
            ),
          ]);
      },
    }),
    { attachTo: document.body },
  );
  mounted.push(wrapper);
  const item = document.body.querySelector<HTMLElement>("[data-drag-draggable]")!;
  const target = document.body.querySelector<HTMLElement>("[data-drag-droppable]")!;
  return {
    events,
    item,
    target,
    lift: () => document.body.querySelector<HTMLElement>("[data-slot=drag-lift]"),
  };
}

afterEach(async () => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.replaceChildren();
  window.scrollTo(0, 0);
  if (isChromium) {
    await cdp().send("Emulation.setTouchEmulationEnabled", {
      enabled: false,
      maxTouchPoints: 1,
    });
    await cdp().send("Emulation.setEmulatedMedia", { features: [] });
  }
});

describe("Drag in a browser", () => {
  it.skipIf(!isChromium)(
    "starts after the mouse threshold, follows the pointer unclamped, drops, and settles",
    async () => {
      const { events, item, lift } = mountDrag();

      await mouse("mousePressed", 30, 100);
      await mouse("mouseMoved", 35, 100);
      await wait(30);
      expect(events.start).not.toHaveBeenCalled();
      expect(lift()).toBeNull();
      await mouse("mouseReleased", 35, 100);

      await mouse("mousePressed", 30, 100);
      await mouse("mouseMoved", 38, 100);
      await wait(30);
      expect(events.start).toHaveBeenCalledTimes(1);
      expect(lift()).not.toBeNull();
      expect(item.hasAttribute("data-dragging")).toBe(true);
      expect(document.documentElement.hasAttribute("data-dragging")).toBe(true);

      await mouse("mouseMoved", 200, 130);
      await wait(30);
      const rect = lift()!.getBoundingClientRect();
      expect(rect.left).toBeCloseTo(190, 0);
      expect(rect.top).toBeCloseTo(110, 0);
      expect(rect.width).toBeCloseTo(120, 0);
      expect(rect.height).toBeCloseTo(40, 0);
      expect(document.body.querySelector("[data-testid=lift-content]")?.textContent).toBe("a");

      await mouse("mouseReleased", 200, 130);
      await wait(30);
      expect(events.end).toHaveBeenCalledOnce();
      expect(events.end.mock.calls[0]?.[1]).toBe("drop");
      expect(events.cancel).not.toHaveBeenCalled();
      expect(lift()).not.toBeNull();

      await wait(260);
      expect(lift()).toBeNull();
      expect(item.hasAttribute("data-dragging")).toBe(false);
      expect(document.documentElement.hasAttribute("data-dragging")).toBe(false);
    },
  );

  it("supports keyboard lift and cancellation without leaking Escape to the page", async () => {
    const { events, item, lift } = mountDrag();
    const heard = vi.fn();
    const listener = (event: KeyboardEvent) => {
      if (event.key === "Escape") heard();
    };
    window.addEventListener("keydown", listener);
    window.addEventListener("keydown", listener, { capture: true });
    try {
      item.focus();
      await userEvent.keyboard(" ");
      await wait(30);
      expect(events.start).toHaveBeenCalledTimes(1);
      expect(lift()!.getBoundingClientRect().left).toBeCloseTo(26, 0);

      await userEvent.keyboard("{ArrowRight}");
      await wait(30);
      await userEvent.keyboard("{Escape}");
      expect(events.cancel).toHaveBeenCalledOnce();
      expect(events.end).not.toHaveBeenCalled();
      expect(heard).not.toHaveBeenCalled();

      await wait(260);
      await userEvent.keyboard("{Escape}");
      expect(heard).toHaveBeenCalledTimes(2);
    } finally {
      window.removeEventListener("keydown", listener);
      window.removeEventListener("keydown", listener, { capture: true });
    }
  });

  it.skipIf(!isChromium)("passes the pointer activation event to DragLift modifiers", async () => {
    const { lift } = mountDrag([keepGrabInside(60, 20)]);
    await mouse("mousePressed", 130, 100);
    await mouse("mouseMoved", 138, 100);
    await wait(30);
    expect(lift()!.getBoundingClientRect().left).toBeCloseTo(98, 0);
    await mouse("mouseReleased", 138, 100);
  });

  it.skipIf(!isChromium)(
    "keeps the refusal hint inside the window and apart from the lifted copy",
    async () => {
      const { lift } = mountDrag([], true);
      await mouse("mousePressed", 30, 100);
      await mouse("mouseMoved", 38, 100);
      await wait(80);
      const hint = document.body.querySelector<HTMLElement>("[data-slot=drag-refusal-hint]")!;
      expect(hint.textContent).toBe("Can't move here");
      expect(hint.style.visibility).toBe("visible");
      expect(document.documentElement.hasAttribute("data-drag-refused")).toBe(true);

      await mouse("mouseMoved", window.innerWidth - 10, 100);
      await wait(80);
      const hintRect = hint.getBoundingClientRect();
      const liftRect = lift()!.getBoundingClientRect();
      expect(hintRect.right).toBeLessThanOrEqual(liftRect.left);
      expect(hintRect.left).toBeGreaterThanOrEqual(8);
      expect(hintRect.right).toBeLessThanOrEqual(window.innerWidth - 8);

      await mouse("mouseReleased", window.innerWidth - 10, 100);
      await wait(30);
      expect(document.body.querySelector("[data-slot=drag-refusal-hint]")).toBeNull();
      expect(document.documentElement.hasAttribute("data-drag-refused")).toBe(false);
    },
  );

  it.skipIf(!isChromium)("does not settle or glide when reduced motion is requested", async () => {
    await cdp().send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    const { item, lift } = mountDrag();
    await mouse("mousePressed", 30, 100);
    await mouse("mouseMoved", 38, 100);
    await mouse("mouseReleased", 38, 100);
    await wait(20);
    expect(lift()).toBeNull();
    expect(item.hasAttribute("data-dragging")).toBe(false);
  });

  it.skipIf(!isChromium)(
    "uses DragLift as the single continuous auto-scroller when DragScope scroll is off",
    async () => {
      const { events } = mountDrag();
      await mouse("mousePressed", 30, 100);
      await mouse("mouseMoved", 38, 100);
      await mouse("mouseMoved", 38, window.innerHeight - 1);
      await wait(100);
      expect(events.start).toHaveBeenCalledOnce();
      expect(window.scrollY).toBeGreaterThan(0);
      await mouse("mouseReleased", 38, window.innerHeight - 1);
      const stopped = window.scrollY;
      await wait(80);
      expect(window.scrollY).toBe(stopped);
    },
  );

  it.skipIf(!isChromium)(
    "auto-scrolls from DragScope when no DragLift owns the animation",
    async () => {
      const { events } = mountDrag([], false, { lift: false, scopeAutoScroll: true });
      await mouse("mousePressed", 30, 100);
      await mouse("mouseMoved", 38, 100);
      await mouse("mouseMoved", 38, window.innerHeight - 1);
      await wait(100);
      expect(events.start).toHaveBeenCalledOnce();
      expect(window.scrollY).toBeGreaterThan(0);
      await mouse("mouseReleased", 38, window.innerHeight - 1);
      const stopped = window.scrollY;
      await wait(80);
      expect(window.scrollY).toBe(stopped);
    },
  );

  it.skipIf(!isChromium)(
    "lets an immediate finger move scroll, but lifts after a hold and then starts the drag",
    async () => {
      await cdp().send("Emulation.setTouchEmulationEnabled", {
        enabled: true,
        maxTouchPoints: 1,
      });
      const { events } = mountDrag();

      await touch("touchStart", 30, 100);
      await wait(50);
      await touch("touchMove", 60, 100);
      await wait(50);
      expect(events.start).not.toHaveBeenCalled();
      await touch("touchEnd", 60, 100);

      await touch("touchStart", 30, 100);
      await wait(550);
      for (let step = 1; step <= 4; step += 1) {
        await touch("touchMove", 30 + step * 6, 100);
      }
      await wait(50);
      expect(events.start).toHaveBeenCalledTimes(1);
      await touch("touchEnd", 54, 100);
      await wait(30);
      expect(events.cancel).not.toHaveBeenCalled();
      expect(events.end).toHaveBeenCalledOnce();
    },
  );

  it.skipIf(!isChromium)(
    "keeps a held press passive and cancels when a second finger joins",
    async () => {
      await cdp().send("Emulation.setTouchEmulationEnabled", {
        enabled: true,
        maxTouchPoints: 2,
      });
      const { events } = mountDrag();

      await touch("touchStart", 30, 100);
      await wait(550);
      await touch("touchEnd", 30, 100);
      expect(events.start).not.toHaveBeenCalled();

      await touch("touchStart", 30, 100);
      await wait(550);
      await touch("touchMove", 30, 100, 2);
      await wait(30);
      expect(events.start).not.toHaveBeenCalled();
      await touch("touchEnd", 30, 100);
    },
  );
});
