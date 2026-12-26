import { describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import { createDragEngine } from "../../lib/drag-engine";
import { createDragAnnouncements } from "./drag-announcements";
import { moveBetweenLists, placeInList, useDragLists } from "./drag-lists";
import { listKeyboardCoordinates, useDragAcrossLists } from "./drag-sensors";

const rect = (top: number, left = 0, width = 100, height = 40) => ({
  top,
  left,
  width,
  height,
});

const pointer = (type: string, init: Partial<PointerEvent> = {}) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, {
    button: 0,
    clientX: 0,
    clientY: 0,
    isPrimary: true,
    pointerId: 1,
    pointerType: "mouse",
    ...init,
  });
  return event as PointerEvent;
};

describe("drag", () => {
  it("keeps a settling snapshot after a drop, then clears it", () => {
    vi.useFakeTimers();
    const engine = createDragEngine();
    const element = document.createElement("div");
    document.body.append(element);
    const session = {
      activatorEvent: null,
      data: {},
      delta: { x: 0, y: 0 },
      id: "a",
      keyboard: false,
      over: null,
      pointer: { x: 0, y: 0 },
      rect: element.getBoundingClientRect(),
    };

    engine.active.value = session;
    engine.cancel();
    expect(engine.settling.value).toEqual({ reason: "cancel", session });

    vi.advanceTimersByTime(200);
    expect(engine.settling.value).toBeNull();
    vi.useRealTimers();
    element.remove();
  });

  it("finds the next place by keyboard in each direction", () => {
    const a = { id: "a", rect: rect(0) };
    const b = { id: "b", rect: rect(100) };
    const left = { id: "left", rect: rect(100, -200) };
    const right = { id: "right", rect: rect(100, 200) };

    expect(listKeyboardCoordinates(a, [a, b], "down")?.id).toBe("b");
    expect(listKeyboardCoordinates(b, [a, b], "up")?.id).toBe("a");
    expect(listKeyboardCoordinates(b, [left, right], "left")?.id).toBe("left");
    expect(listKeyboardCoordinates(b, [left, right], "right")?.id).toBe("right");
  });

  it("cancels a pointercancel and restores the page's inline interaction styles", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    const onDragCancel = vi.fn();
    const onDragEnd = vi.fn();
    const engine = createDragEngine({ onDragCancel, onDragEnd });
    const element = document.createElement("div");
    const target = document.createElement("div");
    document.body.append(element, target);
    engine.registerDraggable({ id: "a", data: {}, element });
    engine.registerDroppable({ id: "b", data: {}, element: target });
    const hit = vi.fn(() => target);
    Object.defineProperty(document, "elementFromPoint", { configurable: true, value: hit });
    document.body.style.userSelect = "text";
    document.documentElement.style.cursor = "wait";
    engine.startPointer(pointer("pointerdown", { clientX: 0, clientY: 0 }), {
      id: "a",
      data: {},
      element,
    });
    window.dispatchEvent(pointer("pointermove", { clientX: 20, clientY: 0 }));
    expect(engine.active.value?.over?.id).toBe("b");

    window.dispatchEvent(pointer("pointercancel", { clientX: 20, clientY: 0 }));

    expect(engine.active.value).toBeNull();
    expect(onDragCancel).toHaveBeenCalledOnce();
    expect(onDragEnd).not.toHaveBeenCalled();
    expect(document.body.style.userSelect).toBe("text");
    expect(document.documentElement.style.cursor).toBe("wait");
    Reflect.deleteProperty(document, "elementFromPoint");
    document.body.style.removeProperty("user-select");
    document.documentElement.style.removeProperty("cursor");
    element.remove();
    target.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("does not disturb page styles when a press never starts a drag", () => {
    const engine = createDragEngine();
    document.body.style.userSelect = "text";
    document.documentElement.style.cursor = "wait";
    const event = new Event("pointerdown", { bubbles: true });
    Object.assign(event, { isPrimary: false, pointerType: "mouse" });
    engine.startPointer(event as PointerEvent, {
      id: "a",
      data: {},
      element: document.createElement("div"),
    });
    window.dispatchEvent(pointer("pointerup", { isPrimary: false }));
    expect(engine.active.value).toBeNull();
    expect(document.body.style.userSelect).toBe("text");
    expect(document.documentElement.style.cursor).toBe("wait");
    document.body.style.removeProperty("user-select");
    document.documentElement.style.removeProperty("cursor");
  });

  it("ignores pointerup and pointercancel from a different pointer", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    const onDragCancel = vi.fn();
    const onDragEnd = vi.fn();
    const engine = createDragEngine({ onDragCancel, onDragEnd });
    const element = document.createElement("div");
    document.body.append(element);
    engine.registerDraggable({ id: "a", data: {}, element });
    engine.startPointer(pointer("pointerdown", { pointerId: 3 }), {
      id: "a",
      data: {},
      element,
    });
    window.dispatchEvent(pointer("pointermove", { pointerId: 3, clientX: 20, clientY: 100 }));
    expect(engine.active.value).not.toBeNull();

    window.dispatchEvent(pointer("pointerup", { pointerId: 4 }));
    window.dispatchEvent(pointer("pointercancel", { pointerId: 5 }));
    expect(engine.active.value).not.toBeNull();
    expect(onDragCancel).not.toHaveBeenCalled();

    window.dispatchEvent(pointer("pointerup", { pointerId: 3, clientX: 20, clientY: 100 }));
    expect(engine.active.value).toBeNull();
    expect(onDragCancel).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(200);
    element.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("moves an item between lists at a position", () => {
    const items = { todo: ["a", "b"], doing: ["c"] };
    const next = moveBetweenLists(items, "todo", "doing", "b", 1);
    expect(next.todo).toEqual(["a"]);
    expect(next.doing).toEqual(["c", "b"]);
    expect(items.todo).toEqual(["a", "b"]);
  });

  it("places an item in its own list", () => {
    const items = { todo: ["a", "b", "c"] };
    const next = placeInList(items, "c", "todo", 0, ["todo"]);
    expect(next.todo).toEqual(["c", "a", "b"]);
  });

  it("announces a lift, a move over and a drop", () => {
    const announcements = createDragAnnouncements({
      name: (id) => String(id),
      place: (_activeId, overId) => ({
        place: overId == null ? "Todo" : "Doing",
        position: overId == null ? 1 : 2,
        count: 3,
      }),
    });
    expect(announcements.onDragStart({ activeId: "a" })).toContain("Picked up a");
    expect(announcements.onDragOver({ activeId: "a", overId: "doing" })).toContain(
      "Doing, position 2 of 3",
    );
    expect(announcements.onDragEnd({ activeId: "a", overId: "doing" })).toContain("Dropped a");
  });

  it("holds a moved item over itself until the next arrow or reset", () => {
    const tracker = useDragAcrossLists(() => [{ id: "other" }]);
    tracker.moved(true);
    expect(tracker.isOverSelf()).toBe(true);
    expect(tracker.collisionDetection({ active: { id: "a" } })).toEqual([{ id: "a" }]);
    expect(
      tracker.coordinateGetter(
        null,
        [{ id: "b", rect: { left: 0, top: 0, width: 1, height: 1 } }],
        "down",
      ),
    ).toEqual({ id: "b", rect: { left: 0, top: 0, width: 1, height: 1 } });
    expect(tracker.isOverSelf()).toBe(false);
    tracker.reset();
    expect(tracker.collisionDetection({ active: { id: "a" } })).toEqual([{ id: "other" }]);
  });

  it("honours custom drag messages and restores a refused drop", () => {
    const items = reactive({ todo: ["a"], done: [] as string[] });
    const announce = vi.fn();
    const drag = useDragLists({
      lists: ["todo", "done"] as const,
      items,
      onItemsChange: (next) => {
        items.todo = [...next.todo];
        items.done = [...next.done];
      },
      listName: (list) => (list === "todo" ? "Todo" : "Done"),
      itemName: () => "A",
      refuse: (_from, to) => (to === "done" ? "Done is locked." : null),
      announce,
      messages: {
        pickedUp: ({ name }) => `Lift ${name}.`,
        refusedDrop: ({ name, place, reason }) => `${reason} ${name} stays in ${place}.`,
      },
    });

    drag.start("a");
    expect(announce).toHaveBeenLastCalledWith("Lift A.");
    drag.over("a", "done", 0);
    expect(announce).toHaveBeenLastCalledWith("A can't go to Done. Done is locked.");
    expect(items.done).toEqual([]);
    drag.end();
    expect(items.todo).toEqual(["a"]);
    expect(announce).toHaveBeenLastCalledWith("Done is locked. A stays in Todo.");
  });
});
