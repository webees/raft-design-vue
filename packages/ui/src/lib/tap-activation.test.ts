import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, ref } from "vue";

import { attachTapActivation, isTextEntry, useTapActivation } from "./tap-activation";

const touch = (identifier: number, clientX = 0, clientY = 0, touchType = "direct") =>
  ({ identifier, clientX, clientY, touchType }) as unknown as Touch;

let detach: (() => void) | undefined;

function dispatch(
  element: HTMLElement,
  type: string,
  init: Record<string, unknown>,
  cancelable = true,
) {
  const event = new Event(type, { bubbles: true, cancelable });
  Object.assign(event, init);
  element.dispatchEvent(event);
  return event;
}

function mountButton() {
  const button = document.createElement("button");
  document.body.append(button);
  let clicks = 0;
  button.addEventListener("click", () => clicks++);
  detach = attachTapActivation(button);
  return { button, clicks: () => clicks };
}

describe("attachTapActivation", () => {
  afterEach(() => {
    detach?.();
    detach = undefined;
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("clicks when the finger lifts, and swallows the browser's echo click", () => {
    const { button, clicks } = mountButton();

    dispatch(button, "touchstart", { touches: [touch(1)], changedTouches: [touch(1)] });
    const end = dispatch(button, "touchend", { touches: [], changedTouches: [touch(1)] });

    expect(end.defaultPrevented).toBe(true);
    expect(clicks()).toBe(1);

    const echo = new MouseEvent("click", { bubbles: true, cancelable: true });
    button.dispatchEvent(echo);
    expect(echo.defaultPrevented).toBe(true);
    expect(clicks()).toBe(1);
  });

  it("does not activate when the finger moved past the slop", () => {
    const { button, clicks } = mountButton();

    dispatch(button, "touchstart", { touches: [touch(1)], changedTouches: [touch(1)] });
    dispatch(button, "touchmove", { touches: [touch(1, 40, 0)], changedTouches: [] });
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(1, 40, 0)] });

    expect(clicks()).toBe(0);
  });

  it("ignores missing, stylus and multi-touch gestures", () => {
    const { button, clicks } = mountButton();
    dispatch(button, "touchstart", { touches: [touch(1), touch(2)], changedTouches: [] });
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(1)] });
    dispatch(button, "touchstart", {
      touches: [touch(3, 0, 0, "stylus")],
      changedTouches: [touch(3, 0, 0, "stylus")],
    });
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(3)] });
    expect(clicks()).toBe(0);
  });

  it("rejects cancelled, expired, disabled, moved and off-target taps", () => {
    const { button, clicks } = mountButton();
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    button.getBoundingClientRect = () => new DOMRect(10, 10, 20, 20);

    dispatch(button, "touchstart", {
      touches: [touch(1, 20, 20)],
      changedTouches: [touch(1, 20, 20)],
    });
    dispatch(button, "touchcancel", {});
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(1, 20, 20)] });

    dispatch(button, "touchstart", {
      touches: [touch(1, 20, 20)],
      changedTouches: [touch(1, 20, 20)],
    });
    now += 600;
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(1, 20, 20)] });

    dispatch(button, "touchstart", {
      touches: [touch(1, 20, 20)],
      changedTouches: [touch(1, 20, 20)],
    });
    const cancelledEnd = dispatch(
      button,
      "touchend",
      { touches: [], changedTouches: [touch(1, 20, 20)] },
      false,
    );
    expect(cancelledEnd.defaultPrevented).toBe(false);

    now = 2000;
    dispatch(button, "touchstart", {
      touches: [touch(1, 20, 20)],
      changedTouches: [touch(1, 20, 20)],
    });
    dispatch(button, "touchend", {
      touches: [touch(2, 20, 20)],
      changedTouches: [touch(1, 20, 20)],
    });

    dispatch(button, "touchstart", {
      touches: [touch(1, 20, 20)],
      changedTouches: [touch(1, 20, 20)],
    });
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(2, 20, 20)] });

    dispatch(button, "touchstart", {
      touches: [touch(1, 20, 20)],
      changedTouches: [touch(1, 20, 20)],
    });
    dispatch(button, "touchmove", { touches: null });
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(1, 50, 20)] });

    dispatch(button, "touchstart", {
      touches: [touch(1, 0, 0)],
      changedTouches: [touch(1, 0, 0)],
    });
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(1, 0, 0)] });

    dispatch(button, "touchstart", {
      touches: [touch(1, 20, 20)],
      changedTouches: [touch(1, 20, 20)],
    });
    button.setAttribute("aria-disabled", "true");
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(1, 20, 20)] });

    expect(clicks()).toBe(0);
  });

  it("refocuses non-text controls but leaves an active text entry in place", () => {
    const { button, clicks } = mountButton();
    const focus = vi.spyOn(button, "focus");
    dispatch(button, "touchstart", { touches: [touch(1)], changedTouches: [touch(1)] });
    const end = dispatch(button, "touchend", {
      touches: [],
      changedTouches: [touch(1)],
    });
    expect(end.defaultPrevented).toBe(true);
    expect(clicks()).toBe(1);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });

    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    focus.mockClear();
    dispatch(button, "touchstart", { touches: [touch(2)], changedTouches: [touch(2)] });
    dispatch(button, "touchend", { touches: [], changedTouches: [touch(2)] });
    expect(document.activeElement).toBe(input);
    expect(focus).not.toHaveBeenCalled();
  });

  it("ends the echo window on keyboard and non-touch pointer input", () => {
    const { button, clicks } = mountButton();
    const tap = () => {
      dispatch(button, "touchstart", { touches: [touch(1)], changedTouches: [touch(1)] });
      dispatch(button, "touchend", { touches: [], changedTouches: [touch(1)] });
    };
    tap();
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(clicks()).toBe(2);

    tap();
    dispatch(button, "pointerdown", { pointerType: "mouse" });
    button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(clicks()).toBe(4);
  });

  it("recognises editable text controls and non-text inputs", () => {
    expect(isTextEntry(null)).toBe(false);
    expect(isTextEntry(document.createElement("textarea"))).toBe(true);
    const editable = document.createElement("div");
    Object.defineProperty(editable, "isContentEditable", { value: true });
    expect(isTextEntry(editable)).toBe(true);
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    expect(isTextEntry(checkbox)).toBe(false);
    expect(isTextEntry(document.createElement("input"))).toBe(true);
  });

  it("detaches the template-ref activation when the target or enabled flag changes", async () => {
    const scope = effectScope();
    const enabled = ref(true);
    const setTarget = scope.run(() => useTapActivation(enabled))!;
    const button = document.createElement("button");
    document.body.append(button);
    setTarget(button);
    await nextTick();
    dispatch(button, "touchstart", { touches: [touch(1)], changedTouches: [touch(1)] });
    const end = dispatch(button, "touchend", { touches: [], changedTouches: [touch(1)] });
    expect(end.defaultPrevented).toBe(true);

    enabled.value = false;
    await nextTick();
    dispatch(button, "touchstart", { touches: [touch(2)], changedTouches: [touch(2)] });
    const ignored = dispatch(button, "touchend", { touches: [], changedTouches: [touch(2)] });
    expect(ignored.defaultPrevented).toBe(false);
    scope.stop();
  });
});
