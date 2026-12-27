import { afterEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import { createDragEngine } from "../../lib/drag-engine";
import { createDragAnnouncements } from "./drag-announcements";
import { dragListStrategy, moveBetweenLists, placeInList, useDragLists } from "./drag-lists";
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

const domRect = (top: number, left = 0, width = 100, height = 40) =>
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

const touchList = (points: Array<{ clientX: number; clientY: number }>) => {
  const list = [...points] as unknown as TouchList & { item(index: number): unknown };
  Object.defineProperty(list, "item", {
    value: (index: number) => points[index] ?? null,
  });
  return list;
};

const touchEvent = (
  type: string,
  touches: Array<{ clientX: number; clientY: number }>,
  changedTouches = touches.slice(0, 1),
) => {
  const event = new Event(type, { bubbles: true, cancelable: true }) as TouchEvent;
  Object.defineProperties(event, {
    changedTouches: { value: touchList(changedTouches) },
    touches: { value: touchList(touches) },
  });
  return event;
};

const setHit = (hit: Element | null) =>
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    value: () => hit,
  });

afterEach(() => {
  document.body.innerHTML = "";
  document.body.style.removeProperty("user-select");
  document.documentElement.style.removeProperty("cursor");
  Reflect.deleteProperty(document, "elementFromPoint");
  Reflect.deleteProperty(document, "visibilityState");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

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
    expect(onDragCancel).not.toHaveBeenCalled();
    expect(onDragEnd).toHaveBeenCalledOnce();
    expect(onDragEnd.mock.calls[0]?.[0].over).toBeNull();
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

describe("drag engine behavior", () => {
  it("runs pointer activation, over deduplication, and a real drop with settling", () => {
    vi.useFakeTimers();
    const view = window;
    vi.spyOn(view, "requestAnimationFrame").mockImplementation(() => 1);
    const onDragStart = vi.fn();
    const onDragMove = vi.fn();
    const onDragOver = vi.fn();
    const onDragEnd = vi.fn();
    const onDragCancel = vi.fn();
    const engine = createDragEngine({
      onDragCancel,
      onDragEnd,
      onDragMove,
      onDragOver,
      onDragStart,
    });
    const element = document.createElement("div");
    const target = document.createElement("div");
    target.getBoundingClientRect = () => domRect(100);
    document.body.append(element, target);
    const registration = { data: {}, element, id: "a" };
    const drop = { data: { kind: "target" }, element: target, id: "b" };
    engine.registerDraggable(registration);
    const unregisterDrop = engine.registerDroppable(drop);
    setHit(target);

    engine.startPointer(pointer("pointerdown"), registration);
    window.dispatchEvent(pointer("pointermove", { clientX: 4, clientY: 4 }));
    expect(engine.active.value).toBeNull();
    expect(onDragStart).not.toHaveBeenCalled();

    window.dispatchEvent(pointer("pointermove", { clientX: 20, clientY: 150 }));
    expect(engine.active.value?.over?.id).toBe("b");
    expect(engine.active.value?.over?.placement).toBe("after");
    expect(onDragStart).toHaveBeenCalledOnce();
    expect(onDragMove).toHaveBeenCalledTimes(1);
    expect(onDragOver).toHaveBeenCalledTimes(1);
    expect(document.documentElement.style.cursor).toBe("grabbing");
    expect(document.body.style.userSelect).toBe("none");

    window.dispatchEvent(pointer("pointermove", { clientX: 24, clientY: 150 }));
    expect(onDragMove).toHaveBeenCalledTimes(2);
    expect(onDragOver).toHaveBeenCalledTimes(1);

    unregisterDrop();
    window.dispatchEvent(pointer("pointermove", { clientX: 30, clientY: 150 }));
    expect(onDragOver).toHaveBeenCalledTimes(2);
    expect(onDragOver.mock.calls[1]?.[0].over).toBeNull();

    engine.registerDroppable(drop);
    window.dispatchEvent(pointer("pointermove", { clientX: 30, clientY: 150 }));
    window.dispatchEvent(pointer("pointerup", { clientX: 30, clientY: 150 }));
    expect(onDragEnd).toHaveBeenCalledOnce();
    expect(onDragEnd.mock.calls[0]?.[0].over?.id).toBe("b");
    expect(onDragCancel).not.toHaveBeenCalled();
    expect(engine.active.value).toBeNull();
    expect(engine.settling.value?.reason).toBe("drop");

    vi.advanceTimersByTime(200);
    expect(engine.settling.value).toBeNull();
    expect(document.documentElement.style.cursor).toBe("");
    expect(document.body.style.userSelect).toBe("");
  });

  it("ignores disabled, non-primary, secondary-button, and editable pointer targets", () => {
    const engine = createDragEngine();
    const element = document.createElement("div");
    const input = document.createElement("input");
    document.body.append(element, input);
    const registration = { data: {}, element, id: "a" };
    engine.startPointer(pointer("pointerdown", { pointerId: 1 }), {
      ...registration,
      disabled: true,
    });
    engine.startPointer(pointer("pointerdown", { isPrimary: false }), registration);
    engine.startPointer(pointer("pointerdown", { button: 2 }), registration);
    const editableEvent = pointer("pointerdown");
    Object.defineProperty(editableEvent, "target", { value: input });
    engine.startPointer(editableEvent, registration);
    expect(engine.active.value).toBeNull();

    const disabledEngine = createDragEngine({ disabled: () => true });
    disabledEngine.keyboard.start(registration);
    disabledEngine.startPointer(pointer("pointerdown"), registration);
    expect(disabledEngine.active.value).toBeNull();
  });

  it("cancels pointer and keyboard drags on Escape, resize, blur, and hidden documents", () => {
    vi.useFakeTimers();
    const onDragCancel = vi.fn();
    const onDragEnd = vi.fn();
    const engine = createDragEngine({ onDragCancel, onDragEnd });
    const element = document.createElement("div");
    document.body.append(element);
    const registration = { data: {}, element, id: "a" };

    engine.keyboard.start(registration);
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onDragCancel).toHaveBeenCalledTimes(1);

    engine.keyboard.start(registration);
    expect(engine.active.value?.keyboard).toBe(true);
    const escapeKey = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "Escape",
    });
    expect(escapeKey.key).toBe("Escape");
    expect(document.body.dispatchEvent(escapeKey)).toBe(false);
    expect(escapeKey.defaultPrevented).toBe(true);
    expect(onDragCancel).toHaveBeenCalledTimes(2);

    engine.keyboard.start(registration);
    window.dispatchEvent(new Event("resize"));
    expect(onDragCancel).toHaveBeenCalledTimes(3);

    engine.startPointer(pointer("pointerdown", { pointerId: 7 }), registration);
    window.dispatchEvent(pointer("pointermove", { clientX: 20, clientY: 20, pointerId: 7 }));
    window.dispatchEvent(new Event("blur"));
    expect(onDragCancel).toHaveBeenCalledTimes(4);
    expect(onDragEnd).not.toHaveBeenCalled();
  });

  it("supports keyboard navigation, bounds, rejection filters, and drop", () => {
    vi.useFakeTimers();
    const onDragOver = vi.fn();
    const onDragEnd = vi.fn();
    const engine = createDragEngine({ onDragEnd, onDragOver });
    const element = document.createElement("div");
    const first = document.createElement("div");
    const second = document.createElement("div");
    const left = document.createElement("div");
    const refused = document.createElement("div");
    first.getBoundingClientRect = () => domRect(100);
    second.getBoundingClientRect = () => domRect(200);
    left.getBoundingClientRect = () => domRect(300, -100);
    refused.getBoundingClientRect = () => domRect(50);
    document.body.append(element, first, second, left, refused);
    const registration = { data: {}, element, id: "a" };
    engine.keyboard.start(registration);
    engine.keyboard.start(registration);
    expect(engine.active.value?.keyboard).toBe(true);
    engine.registerDroppable({ data: {}, element: first, id: "first" });
    engine.registerDroppable({ data: {}, element: second, id: "second" });
    engine.registerDroppable({ data: {}, element: left, id: "left" });
    engine.registerDroppable({
      accept: () => false,
      data: {},
      element: refused,
      id: "refused",
    });

    engine.keyboard.move("down");
    expect(engine.active.value?.over?.id).toBe("first");
    engine.keyboard.move("down");
    expect(engine.active.value?.over?.id).toBe("second");
    engine.keyboard.move("down");
    expect(engine.active.value?.over?.id).toBe("left");
    engine.keyboard.move("down");
    expect(engine.active.value?.over?.id).toBe("left");
    engine.keyboard.move("up");
    expect(engine.active.value?.over?.id).toBe("second");
    engine.keyboard.move("left");
    expect(engine.active.value?.over?.id).toBe("first");
    expect(engine.active.value?.over?.placement).toBe("before");
    expect(onDragOver).toHaveBeenCalledTimes(6);

    engine.keyboard.drop();
    expect(onDragEnd).toHaveBeenCalledOnce();
    expect(engine.active.value).toBeNull();
    vi.advanceTimersByTime(300);
    expect(engine.settling.value).toBeNull();
  });

  it("auto-scrolls the nearest container and stops its frame after the drag", () => {
    vi.useFakeTimers();
    const frames: FrameRequestCallback[] = [];
    const requestFrame = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback) => {
        frames.push(callback);
        return 9;
      });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    const engine = createDragEngine();
    const scroller = document.createElement("div");
    scroller.style.overflowX = "auto";
    scroller.style.overflowY = "auto";
    const scrollBy = vi.fn();
    Object.defineProperty(scroller, "scrollBy", { configurable: true, value: scrollBy });
    for (const [property, value] of [
      ["clientHeight", 100],
      ["clientWidth", 100],
      ["scrollHeight", 400],
      ["scrollWidth", 400],
    ] as const) {
      Object.defineProperty(scroller, property, { configurable: true, value });
    }
    const element = document.createElement("div");
    scroller.append(element);
    document.body.append(scroller);
    const registration = { data: {}, element, id: "a" };
    engine.startPointer(pointer("pointerdown"), registration);
    window.dispatchEvent(pointer("pointermove", { clientX: 10, clientY: 10 }));
    expect(requestFrame).toHaveBeenCalled();
    frames[0]?.(0);
    expect(scrollBy).toHaveBeenCalledWith({ left: -12, top: -12 });

    window.dispatchEvent(pointer("pointerup", { clientX: 10, clientY: 10 }));
    frames[0]?.(1);
    expect(scrollBy).toHaveBeenCalledTimes(1);
  });

  it("takes the touch path for a held single touch and cancels on a second finger", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
    const onDragStart = vi.fn();
    const onDragCancel = vi.fn();
    const onDragEnd = vi.fn();
    const engine = createDragEngine({ onDragCancel, onDragEnd, onDragStart });
    const element = document.createElement("div");
    document.body.append(element);
    const registration = { data: {}, element, id: "a" };
    const down = pointer("pointerdown", {
      clientX: 0,
      clientY: 0,
      pointerId: 9,
      pointerType: "touch",
    });
    engine.startPointer(down, registration);
    vi.advanceTimersByTime(500);
    window.dispatchEvent(
      touchEvent("touchmove", [
        { clientX: 20, clientY: 20 },
        { clientX: 80, clientY: 80 },
      ]),
    );
    expect(engine.active.value).toBeNull();
    expect(onDragStart).not.toHaveBeenCalled();

    engine.startPointer(down, registration);
    vi.advanceTimersByTime(500);
    window.dispatchEvent(touchEvent("touchmove", [{ clientX: 20, clientY: 20 }]));
    expect(engine.active.value).not.toBeNull();
    expect(onDragStart).toHaveBeenCalledOnce();
    window.dispatchEvent(
      touchEvent("touchstart", [
        { clientX: 20, clientY: 20 },
        { clientX: 60, clientY: 60 },
      ]),
    );
    expect(engine.active.value).toBeNull();
    expect(onDragCancel).toHaveBeenCalledOnce();

    engine.startPointer(down, registration);
    vi.advanceTimersByTime(500);
    window.dispatchEvent(touchEvent("touchmove", [{ clientX: 20, clientY: 20 }]));
    window.dispatchEvent(touchEvent("touchend", [], [{ clientX: 30, clientY: 30 }]));
    expect(onDragEnd).toHaveBeenCalledOnce();
  });
});

describe("drag list helpers", () => {
  it("returns vertical sibling offsets only for rows between the active and over positions", () => {
    const rects = [
      { initial: { height: 40 }, translated: { height: 44 } },
      { initial: { height: 40 }, translated: { height: 40 } },
      { initial: { height: 40 }, translated: { height: 40 } },
    ];
    expect(dragListStrategy({ activeIndex: 0, index: 1, overIndex: -1, rects })).toBeNull();
    expect(dragListStrategy({ activeIndex: 0, index: 1, overIndex: 0, rects })).toBeNull();
    expect(dragListStrategy({ activeIndex: 0, index: 0, overIndex: 2, rects })).toBeNull();
    expect(dragListStrategy({ activeIndex: 0, index: 3, overIndex: 2, rects })).toBeNull();
    expect(dragListStrategy({ activeIndex: 0, index: 1, overIndex: 2, rects })).toEqual({
      x: 0,
      y: -40,
      scaleX: 1,
      scaleY: 1,
    });
    expect(dragListStrategy({ activeIndex: 2, index: 0, overIndex: 0, rects })).toEqual({
      x: 0,
      y: 40,
      scaleX: 1,
      scaleY: 1,
    });
    expect(
      dragListStrategy({
        activeIndex: 0,
        index: 1,
        overIndex: 2,
        rects: [null, ...rects.slice(1)],
      }),
    ).toBeNull();
  });

  it("keeps repeated over moves and the final drop in sync before parent props update", () => {
    const items = { done: [] as string[], todo: ["a", "b"] };
    const updates: Array<{ done: string[]; todo: string[] }> = [];
    const announce = vi.fn();
    const drag = useDragLists({
      announce,
      items,
      itemName: (id) => id.toUpperCase(),
      listName: (list) => (list === "todo" ? "Todo" : "Done"),
      lists: ["todo", "done"] as const,
      onItemsChange: (next) => updates.push(next),
    });

    drag.start("a");
    drag.over("a", "done", 0);
    drag.over("a", "done", 0);
    expect(updates.at(-1)).toEqual({ done: ["a"], todo: ["b"] });
    expect(announce).toHaveBeenLastCalledWith("Over Done, position 1 of 1.");
    drag.end();
    expect(announce).toHaveBeenLastCalledWith("Dropped A in Done, position 1 of 1.");
    expect(updates.at(-1)).toEqual({ done: ["a"], todo: ["b"] });
  });

  it("returns the preview home on refusal and restores it on refusal drop or cancel", () => {
    const items = { locked: [] as string[], todo: ["a"] };
    const updates: Array<{ locked: string[]; todo: string[] }> = [];
    const announce = vi.fn();
    const drag = useDragLists({
      announce,
      items,
      itemName: () => "A",
      listName: (list) => (list === "todo" ? "Todo" : "Locked"),
      lists: ["todo", "locked"] as const,
      onItemsChange: (next) => updates.push(next),
      refuse: (_from, to) => (to === "locked" ? "Locked." : null),
    });
    drag.over("a", "locked", 0);
    drag.start("missing");
    drag.start("a");
    drag.over("a", "locked", 0);
    expect(updates.at(-1)).toEqual({ locked: [], todo: ["a"] });
    expect(drag.refusal.value?.reason).toBe("Locked.");
    drag.end();
    expect(updates.at(-1)).toEqual({ locked: [], todo: ["a"] });
    expect(announce).toHaveBeenLastCalledWith(
      "Locked. Cancelled. A is back in Todo, position 1 of 1.",
    );

    drag.start("a");
    drag.over("a", "locked", 0);
    drag.cancel();
    expect(updates.at(-1)).toEqual({ locked: [], todo: ["a"] });
    expect(drag.activeId.value).toBeNull();
    drag.cancel();
  });
});

describe("drag engine edge lifecycle", () => {
  it("honors activation callbacks, reduced motion, and resize measurement", () => {
    vi.useFakeTimers();
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    let observerCallback: ResizeObserverCallback | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          observerCallback = callback;
        }
        observe = observe;
        unobserve = vi.fn();
        disconnect = disconnect;
      },
    );
    const activation = vi.fn(() => ({ mouseDistance: 5, touchDistance: 4 }));
    const onDragEnd = vi.fn();
    const engine = createDragEngine({
      activation,
      autoScroll: () => false,
      disabled: () => false,
      onDragEnd,
    });
    const element = document.createElement("div");
    let measured = domRect(100);
    element.getBoundingClientRect = () => measured;
    document.body.append(element);
    const registration = { data: {}, element, id: "a" };

    engine.startPointer(pointer("pointerdown"), registration);
    window.dispatchEvent(pointer("pointermove", { clientX: 4, clientY: 0 }));
    expect(engine.active.value).toBeNull();
    window.dispatchEvent(pointer("pointermove", { clientX: 5, clientY: 0 }));

    expect(engine.active.value?.rect.top).toBe(100);
    expect(observe).toHaveBeenCalledWith(element);
    observerCallback!([], {} as unknown as ResizeObserver);
    observerCallback!([], {} as unknown as ResizeObserver);
    expect(frames).toHaveLength(1);
    measured = domRect(240);
    frames.shift()!(0);
    expect(engine.active.value?.rect.top).toBe(240);

    window.dispatchEvent(pointer("pointerup", { pointerId: 1 }));
    expect(onDragEnd).toHaveBeenCalledOnce();
    expect(engine.settling.value).toBeNull();
    expect(disconnect).toHaveBeenCalled();
  });

  it("rejects disabled and secondary pointer starts before attaching listeners", () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    const onDragStart = vi.fn();
    let disabled = true;
    const engine = createDragEngine({ disabled: () => disabled, onDragStart });
    const element = document.createElement("div");
    const input = document.createElement("input");
    element.append(input);
    document.body.append(element);
    const registration = { data: {}, element, id: "a", disabled: true };
    const activeRegistration = { data: {}, element, id: "a" };

    engine.startPointer(pointer("pointerdown"), registration);
    engine.startPointer(pointer("pointerdown", { isPrimary: false }), activeRegistration);
    engine.startPointer(pointer("pointerdown", { button: 2 }), activeRegistration);
    const interactive = pointer("pointerdown");
    Object.defineProperty(interactive, "target", { value: input });
    engine.startPointer(interactive, activeRegistration);
    disabled = false;
    window.dispatchEvent(pointer("pointermove", { clientX: 20, clientY: 20 }));
    expect(engine.active.value).toBeNull();

    engine.startPointer(pointer("pointerdown", { pointerId: 9 }), activeRegistration);
    engine.startPointer(pointer("pointerdown", { pointerId: 10 }), activeRegistration);
    window.dispatchEvent(pointer("pointerup", { pointerId: 9 }));
    expect(engine.active.value).toBeNull();
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it("resolves closest droppables, rejects them, and falls back to the nearest accepted target", () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    const engine = createDragEngine({
      canDrop: (_active, over) => over.allow !== false,
    });
    const dragged = document.createElement("div");
    const refused = document.createElement("div");
    const allowed = document.createElement("div");
    const disabled = document.createElement("div");
    const detached = document.createElement("div");
    refused.dataset.dragDroppable = "";
    refused.getBoundingClientRect = () => domRect(100);
    allowed.getBoundingClientRect = () => domRect(200);
    disabled.getBoundingClientRect = () => domRect(0);
    document.body.append(dragged, refused, allowed, disabled);
    const registration = { data: {}, element: dragged, id: "drag" };
    engine.registerDroppable({ accept: () => false, data: {}, element: refused, id: "refused" });
    engine.registerDroppable({
      accept: () => true,
      data: { allow: true },
      element: allowed,
      id: "allowed",
    });
    engine.registerDroppable({ data: {}, disabled: true, element: disabled, id: "disabled" });
    engine.registerDroppable({ data: {}, element: detached, id: "detached" });

    setHit(refused);
    engine.startPointer(pointer("pointerdown"), registration);
    window.dispatchEvent(pointer("pointermove", { clientX: 20, clientY: 0 }));
    expect(engine.active.value?.over?.id).toBe("allowed");

    setHit(null);
    allowed.remove();
    window.dispatchEvent(pointer("pointermove", { clientX: 25, clientY: 0 }));
    expect(engine.active.value?.over).toBeNull();
    window.dispatchEvent(pointer("pointerup", { pointerId: 1 }));
  });

  it("handles pre-hold tolerance, multi-touch cancellation, touch fallbacks, and touch drop", () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    const onDragEnd = vi.fn();
    const engine = createDragEngine({
      activation: () => ({ touchDistance: 8, touchHoldMs: 20, touchTolerance: 10 }),
      onDragEnd,
    });
    const element = document.createElement("div");
    document.body.append(element);
    const registration = { data: {}, element, id: "a" };

    engine.startPointer(pointer("pointerdown", { pointerType: "touch" }), registration);
    window.dispatchEvent(
      touchEvent("touchstart", [
        { clientX: 0, clientY: 0 },
        { clientX: 40, clientY: 40 },
      ]),
    );
    window.dispatchEvent(pointer("pointermove", { clientX: 20, clientY: 20 }));
    expect(engine.active.value).toBeNull();

    engine.startPointer(pointer("pointerdown", { pointerType: "touch" }), registration);
    vi.advanceTimersByTime(20);
    const belowDistance = touchEvent("touchmove", [{ clientX: 4, clientY: 0 }]);
    window.dispatchEvent(belowDistance);
    expect(belowDistance.defaultPrevented).toBe(true);
    expect(engine.active.value).toBeNull();
    window.dispatchEvent(touchEvent("touchmove", [{ clientX: 20, clientY: 0 }]));
    expect(engine.active.value).not.toBeNull();
    window.dispatchEvent(touchEvent("touchmove", [{ clientX: 24, clientY: 0 }], []));
    expect(engine.active.value?.pointer.x).toBe(24);
    window.dispatchEvent(touchEvent("touchend", [], []));

    expect(onDragEnd).toHaveBeenCalledOnce();
    expect(engine.active.value).toBeNull();
  });

  it("cancels touch drags on Escape and resumes keyboard cancellation lifecycle", () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    const onDragCancel = vi.fn();
    const engine = createDragEngine({ onDragCancel });
    const element = document.createElement("div");
    document.body.append(element);
    const registration = { data: {}, element, id: "a" };

    engine.startPointer(pointer("pointerdown", { pointerType: "touch" }), registration);
    const escapeKey = new KeyboardEvent("keydown", { cancelable: true, key: "Escape" });
    window.dispatchEvent(escapeKey);
    expect(escapeKey.defaultPrevented).toBe(true);
    expect(onDragCancel).not.toHaveBeenCalled();

    engine.keyboard.start(registration);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onDragCancel).toHaveBeenCalledOnce();
    engine.keyboard.start(registration);
    window.dispatchEvent(new Event("resize"));
    expect(onDragCancel).toHaveBeenCalledTimes(2);
    engine.cancel();
    engine.keyboard.move("down");
    engine.keyboard.drop();
  });

  it("remeasures active keyboard targets only when the over key changes", () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    const onDragOver = vi.fn();
    const engine = createDragEngine({ onDragOver });
    const dragged = document.createElement("div");
    const target = document.createElement("div");
    target.getBoundingClientRect = () => domRect(100);
    document.body.append(dragged, target);
    const registration = { data: {}, element: dragged, id: "a" };
    setHit(null);

    engine.remeasure();
    engine.keyboard.start(registration);
    engine.keyboard.move("right");
    engine.remeasure();
    expect(onDragOver).not.toHaveBeenCalled();
    engine.registerDroppable({ data: {}, element: target, id: "b" });
    engine.remeasure();
    expect(onDragOver).toHaveBeenCalledOnce();
    engine.remeasure();
    expect(onDragOver).toHaveBeenCalledOnce();
    engine.cancel();
  });

  it("falls back to viewport auto-scroll and stops when the callback disables it", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    let enabled = true;
    const engine = createDragEngine({ autoScroll: () => enabled });
    const element = document.createElement("div");
    document.body.append(element);
    const registration = { data: {}, element, id: "a" };

    engine.startPointer(pointer("pointerdown", { clientX: 1, clientY: 1 }), registration);
    window.dispatchEvent(pointer("pointermove", { clientX: 20, clientY: 1 }));
    frames.shift()!(0);
    expect(scrollBy).toHaveBeenLastCalledWith({ top: -12, left: -12 });

    window.dispatchEvent(pointer("pointermove", { clientX: 500, clientY: 500 }));
    const beforeCenter = scrollBy.mock.calls.length;
    frames.shift()!(0);
    expect(scrollBy).toHaveBeenCalledTimes(beforeCenter);

    window.dispatchEvent(
      pointer("pointermove", { clientX: window.innerWidth - 1, clientY: window.innerHeight - 1 }),
    );
    frames.shift()!(0);
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 12, left: 12 });

    enabled = false;
    const beforeDisabled = scrollBy.mock.calls.length;
    frames.shift()!(0);
    expect(scrollBy).toHaveBeenCalledTimes(beforeDisabled);
    window.dispatchEvent(pointer("pointerup", { pointerId: 1 }));
  });

  it("unregisters draggable and droppable elements idempotently", () => {
    const engine = createDragEngine();
    const element = document.createElement("div");
    const removeDraggable = engine.registerDraggable({ data: {}, element, id: "a" });
    const removeDroppable = engine.registerDroppable({ data: {}, element, id: "b" });
    expect(removeDraggable()).toBe(true);
    expect(removeDraggable()).toBe(false);
    expect(removeDroppable()).toBe(true);
    expect(removeDroppable()).toBe(false);
  });

  it("ignores idle drag phases and cancels before a held touch can begin", () => {
    vi.useFakeTimers();
    const onDragStart = vi.fn();
    const onDragCancel = vi.fn();
    const onDragEnd = vi.fn();
    const engine = createDragEngine({ onDragStart, onDragCancel, onDragEnd });
    const element = document.createElement("div");
    document.body.append(element);
    const registration = { data: {}, element, id: "a" };

    engine.remeasure();
    engine.cancel();
    engine.announce("Idle");
    expect(engine.message.value).toBe("Idle");
    window.dispatchEvent(touchEvent("touchmove", [{ clientX: 10, clientY: 10 }]));
    window.dispatchEvent(touchEvent("touchend", []));
    window.dispatchEvent(touchEvent("touchcancel", []));
    window.dispatchEvent(pointer("pointerup"));
    expect(onDragStart).not.toHaveBeenCalled();

    const down = pointer("pointerdown", {
      clientX: 0,
      clientY: 0,
      pointerId: 12,
      pointerType: "touch",
    });
    engine.startPointer(down, registration);
    window.dispatchEvent(touchEvent("touchmove", []));
    window.dispatchEvent(touchEvent("touchstart", [{ clientX: 0, clientY: 0 }]));
    window.dispatchEvent(touchEvent("touchend", []));
    expect(engine.active.value).toBeNull();

    engine.startPointer(down, registration);
    vi.advanceTimersByTime(500);
    const still = touchEvent("touchmove", [{ clientX: 2, clientY: 0 }]);
    Object.defineProperty(still, "cancelable", { value: false });
    window.dispatchEvent(still);
    expect(still.defaultPrevented).toBe(false);
    expect(engine.active.value).toBeNull();

    const begin = touchEvent("touchmove", [{ clientX: 12, clientY: 0 }]);
    window.dispatchEvent(begin);
    expect(begin.defaultPrevented).toBe(true);
    expect(engine.active.value).not.toBeNull();
    window.dispatchEvent(touchEvent("touchstart", [{ clientX: 12, clientY: 0 }]));
    window.dispatchEvent(touchEvent("touchcancel", []));
    expect(onDragCancel).toHaveBeenCalledTimes(1);

    engine.startPointer(down, registration);
    vi.advanceTimersByTime(500);
    window.dispatchEvent(touchEvent("touchend", []));
    expect(onDragEnd).not.toHaveBeenCalled();

    engine.startPointer(down, registration);
    const far = touchEvent("touchmove", [{ clientX: 50, clientY: 0 }]);
    window.dispatchEvent(far);
    vi.advanceTimersByTime(500);
    expect(engine.active.value).toBeNull();
  });
});
