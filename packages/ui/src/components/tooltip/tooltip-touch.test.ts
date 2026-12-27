import { effectScope } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TOUCH_DRAG_HOLD_MS, TOUCH_DRAG_TOLERANCE_PX } from "../../lib/drag-constants";
import { LONG_PRESS_OWNER_ATTRIBUTE, useTooltipTouch } from "./tooltip-touch";

const pointer = (init: Record<string, unknown> = {}): PointerEvent =>
  ({
    pointerType: "touch",
    pointerId: 4,
    isPrimary: true,
    clientX: 10,
    clientY: 10,
    timeStamp: 100,
    target: null,
    currentTarget: null,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    ...init,
  }) as unknown as PointerEvent;

const mouse = (timeStamp: number, cancelable = true): MouseEvent =>
  ({
    timeStamp,
    cancelable,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    currentTarget: null,
  }) as unknown as MouseEvent;

describe("useTooltipTouch", () => {
  const scopes: ReturnType<typeof effectScope>[] = [];

  afterEach(() => {
    for (const scope of scopes.splice(0)) scope.stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  function setup(options: Partial<Parameters<typeof useTooltipTouch>[0]> = {}) {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    const state = { open: false, opened: 0, closed: 0 };
    const scope = effectScope();
    scopes.push(scope);
    const touch = scope.run(() =>
      useTooltipTouch({
        longPress: true,
        tap: true,
        isOpen: () => state.open,
        open: () => {
          state.open = true;
          state.opened++;
        },
        close: () => {
          state.open = false;
          state.closed++;
        },
        ...options,
      }),
    )!;
    return { trigger, state, touch };
  }

  it("opens after the hold, swallows echo clicks, then closes after release", () => {
    vi.useFakeTimers();
    const { trigger, state, touch } = setup();
    touch.onPointerDownCapture(pointer({ target: trigger, currentTarget: trigger }));
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS - 1);
    expect(state.opened).toBe(0);
    vi.advanceTimersByTime(1);
    expect(state.opened).toBe(1);
    expect(state.open).toBe(true);

    touch.onPointerMove(pointer({ clientX: 100, currentTarget: trigger }));
    touch.onPointerCancel(pointer({ currentTarget: null }));
    vi.advanceTimersByTime(1_499);
    expect(state.closed).toBe(0);
    vi.advanceTimersByTime(1);
    expect(state.closed).toBe(1);

    touch.onPointerDownCapture(
      pointer({ target: trigger, currentTarget: trigger, timeStamp: 500 }),
    );
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS);
    touch.onPointerUp(pointer({ currentTarget: trigger, timeStamp: 1_000 }));
    const echo = mouse(1_200);
    touch.onClickCapture(echo);
    expect(echo.preventDefault).toHaveBeenCalledOnce();
    expect(echo.stopPropagation).toHaveBeenCalledOnce();
    const later = mouse(1_801);
    touch.onClickCapture(later);
    expect(later.preventDefault).not.toHaveBeenCalled();
  });

  it("does not swallow events whose timestamp is zero", () => {
    const { touch } = setup();
    const click = mouse(0);
    touch.onClickCapture(click);
    expect(click.preventDefault).not.toHaveBeenCalled();
    const context = mouse(0);
    touch.onContextMenu(context);
    expect(context.preventDefault).not.toHaveBeenCalled();
    const end = mouse(0);
    touch.onTouchEnd(end as unknown as TouchEvent);
    expect(end.preventDefault).not.toHaveBeenCalled();
  });

  it("cancels a pending hold beyond slop and on a secondary pointer", () => {
    vi.useFakeTimers();
    const { trigger, state, touch } = setup();
    touch.onPointerDownCapture(pointer({ target: trigger, currentTarget: trigger }));
    touch.onPointerMove(
      pointer({
        clientX: 10 + TOUCH_DRAG_TOLERANCE_PX + 1,
        currentTarget: trigger,
      }),
    );
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS);
    expect(state.opened).toBe(0);

    touch.onPointerDownCapture(pointer({ target: trigger, currentTarget: trigger }));
    touch.onPointerDownCapture(
      pointer({ target: trigger, currentTarget: trigger, isPrimary: false, pointerId: 5 }),
    );
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS);
    expect(state.opened).toBe(0);
  });

  it("uses tap mode for native links and ignores non-primary or irrelevant touches", () => {
    const owner = document.createElement("div");
    owner.setAttribute(LONG_PRESS_OWNER_ATTRIBUTE, "");
    const link = document.createElement("a");
    link.href = "#";
    owner.append(link);
    document.body.append(owner);
    const { state, touch } = setup({ longPress: "auto" });

    touch.onPointerDownCapture(pointer({ target: link, currentTarget: owner }));
    touch.onPointerUp(pointer({ currentTarget: owner }));
    expect(state.opened).toBe(1);
    touch.onPointerDownCapture(pointer({ target: link, currentTarget: owner }));
    touch.onPointerUp(pointer({ currentTarget: owner }));
    expect(state.closed).toBe(1);

    touch.onPointerDownCapture(pointer({ target: ownDocument(), currentTarget: owner }));
    touch.onPointerUp(pointer({ currentTarget: owner }));
    expect(state.opened).toBe(2);

    const touchStart = {
      currentTarget: owner,
      stopPropagation: vi.fn(),
    } as unknown as TouchEvent;
    touch.onTouchStart(touchStart);
    expect(touchStart.stopPropagation).not.toHaveBeenCalled();
  });

  it("suppresses native touch menus over an anchor and cleans timers", () => {
    vi.useFakeTimers();
    const owner = document.createElement("div");
    owner.setAttribute(LONG_PRESS_OWNER_ATTRIBUTE, "");
    const trigger = document.createElement("button");
    owner.append(trigger);
    document.body.append(owner);
    const { state, touch } = setup();
    const touchStart = {
      currentTarget: trigger,
      stopPropagation: vi.fn(),
    } as unknown as TouchEvent;
    touch.onTouchStart(touchStart);
    expect(touchStart.stopPropagation).toHaveBeenCalledOnce();

    touch.onPointerDownCapture(pointer({ target: trigger, currentTarget: trigger }));
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS);
    const context = {
      currentTarget: trigger,
      timeStamp: 0,
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    } as unknown as MouseEvent;
    touch.onContextMenu(context);
    expect(context.preventDefault).toHaveBeenCalledOnce();
    expect(context.stopPropagation).toHaveBeenCalledOnce();
    touch.onPointerCancel(pointer({ currentTarget: trigger }));
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS);
    expect(state.open).toBe(true);
  });

  it("clears pending close work when its scope is disposed", () => {
    vi.useFakeTimers();
    const { trigger, state, touch } = setup();
    const scope = scopes.at(-1)!;
    touch.onPointerDownCapture(pointer({ target: trigger, currentTarget: trigger }));
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS);
    touch.onPointerUp(pointer({ currentTarget: trigger }));
    scope.stop();
    vi.advanceTimersByTime(2_000);
    expect(state.closed).toBe(0);
  });

  it("ignores unrelated pointers and handles cancellation, context menus, and touch echoes", () => {
    vi.useFakeTimers();
    const owner = document.createElement("div");
    owner.setAttribute(LONG_PRESS_OWNER_ATTRIBUTE, "");
    const trigger = document.createElement("button");
    owner.append(trigger);
    document.body.append(owner);
    const state = { open: false, opened: 0, closed: 0 };
    const scope = effectScope();
    scopes.push(scope);
    const touch = scope.run(() =>
      useTooltipTouch({
        longPress: true,
        tap: false,
        isOpen: () => state.open,
        open: () => {
          state.open = true;
          state.opened += 1;
        },
        close: () => {
          state.open = false;
          state.closed += 1;
        },
      }),
    )!;

    touch.onPointerDownCapture(pointer({ pointerType: "mouse", target: trigger }));
    touch.onPointerDownCapture(
      pointer({ isPrimary: false, pointerId: 5, target: trigger, currentTarget: trigger }),
    );
    touch.onPointerMove(pointer({ currentTarget: trigger }));
    touch.onPointerUp(pointer({ currentTarget: trigger }));
    touch.onPointerCancel(pointer({ currentTarget: trigger }));

    const touchStart = {
      currentTarget: trigger,
      stopPropagation: vi.fn(),
    } as unknown as TouchEvent;
    touch.onTouchStart(touchStart);
    expect(touchStart.stopPropagation).toHaveBeenCalledOnce();

    touch.onPointerDownCapture(
      pointer({ target: trigger, currentTarget: trigger, clientX: 10, clientY: 10 }),
    );
    touch.onPointerMove(
      pointer({
        currentTarget: trigger,
        clientX: 10 + TOUCH_DRAG_TOLERANCE_PX + 1,
        clientY: 10,
      }),
    );
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS);
    expect(state.opened).toBe(0);

    touch.onPointerDownCapture(pointer({ target: trigger, currentTarget: trigger }));
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS);
    touch.onPointerCancel(pointer({ pointerId: 8, currentTarget: trigger }));
    expect(state.closed).toBe(0);
    touch.onPointerCancel(pointer({ currentTarget: trigger }));
    vi.advanceTimersByTime(2_000);
    expect(state.closed).toBe(1);

    touch.onPointerDownCapture(pointer({ target: trigger, currentTarget: trigger }));
    vi.advanceTimersByTime(TOUCH_DRAG_HOLD_MS);
    touch.onPointerUp(pointer({ currentTarget: trigger, timeStamp: 500 }));
    const context = mouse(600);
    Object.defineProperty(context, "currentTarget", { value: trigger });
    touch.onContextMenu(context);
    expect(context.preventDefault).toHaveBeenCalledOnce();
    expect(context.stopPropagation).toHaveBeenCalledOnce();
    const contextOutsideOwner = mouse(700);
    Object.defineProperty(contextOutsideOwner, "currentTarget", {
      value: document.body,
    });
    touch.onContextMenu(contextOutsideOwner);
    expect(contextOutsideOwner.preventDefault).toHaveBeenCalledOnce();
    expect(contextOutsideOwner.stopPropagation).not.toHaveBeenCalled();

    const echo = { ...mouse(900), cancelable: false };
    touch.onTouchEnd(echo as unknown as TouchEvent);
    expect(echo.preventDefault).not.toHaveBeenCalled();
  });
});

function ownDocument(): EventTarget {
  return document;
}
