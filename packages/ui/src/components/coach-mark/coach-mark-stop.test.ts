import { nextTick, ref } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { startCoachMarkStop } from "./coach-mark-stop";

const button = (label: string) => {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  return element;
};

let frames: FrameRequestCallback[] = [];

const flushFrame = () => {
  const frame = frames.shift();
  frame?.(0);
};

beforeEach(() => {
  frames = [];
  document.body.innerHTML = "";
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

function buildTour() {
  const before = button("Before");
  const target = button("Target");
  const after = button("After");
  const popup = document.createElement("div");
  const first = button("First");
  const last = button("Last");
  popup.append(first, last);
  document.body.append(before, target, after, popup);
  return { before, target, after, popup, first, last };
}

describe("startCoachMarkStop", () => {
  it("holds the located wash and restores the previous value on cleanup", () => {
    const target = button("Target");
    target.setAttribute("data-located", "flash");
    document.body.append(target);
    const stop = startCoachMarkStop(target, ref(null), ref(null), true);
    expect(target.getAttribute("data-located")).toBe("held");
    stop();
    expect(target.getAttribute("data-located")).toBe("flash");
  });

  it("removes the wash when there was none and leaves a later value alone", () => {
    const target = button("Target");
    document.body.append(target);
    const stop = startCoachMarkStop(target, ref(null), ref(null), true);
    stop();
    expect(target.hasAttribute("data-located")).toBe(false);

    const other = button("Other");
    document.body.append(other);
    const second = startCoachMarkStop(other, ref(null), ref(null), true);
    other.setAttribute("data-located", "flash");
    second();
    expect(other.getAttribute("data-located")).toBe("flash");
  });

  it("retries until the Next control mounts, then focuses it", () => {
    const { target, popup, first } = buildTour();
    const popupRef = ref<HTMLElement | null>(popup);
    const nextRef = ref<HTMLElement | null>(null);
    const stop = startCoachMarkStop(target, popupRef, nextRef, true);

    flushFrame();
    expect(frames).toHaveLength(1);
    nextRef.value = first;
    flushFrame();
    expect(document.activeElement).toBe(first);
    stop();
  });

  it("does not pull focus from a field the person is typing in", () => {
    const { target, popup, first } = buildTour();
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    const stop = startCoachMarkStop(target, ref(popup), ref(first), true);
    flushFrame();
    expect(document.activeElement).toBe(input);
    stop();
  });

  it("only moves focus on an anchor change when it was already in the bubble", () => {
    const { target, popup, first, before } = buildTour();
    const nextRef = ref<HTMLElement | null>(first);

    before.focus();
    const outside = startCoachMarkStop(target, ref(popup), nextRef, false);
    flushFrame();
    expect(document.activeElement).toBe(before);
    outside();

    first.focus();
    const inside = startCoachMarkStop(target, ref(popup), nextRef, false);
    flushFrame();
    expect(document.activeElement).toBe(first);
    inside();
  });

  it("loops Tab through the bubble and back into the page", () => {
    const { target, after, popup, first, last } = buildTour();
    const stop = startCoachMarkStop(target, ref(popup), ref(first), true);

    target.focus();
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(first);

    last.focus();
    const forward = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    last.dispatchEvent(forward);
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(after);

    first.focus();
    const backward = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    first.dispatchEvent(backward);
    expect(backward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(target);

    after.focus();
    after.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(last);
    stop();
  });

  it("leaves modified or already handled Tab presses to the page", () => {
    const { before, target, popup, first } = buildTour();
    const stop = startCoachMarkStop(target, ref(popup), ref(first), true);
    before.focus();

    for (const init of [
      { key: "Tab", altKey: true },
      { key: "Tab", ctrlKey: true },
      { key: "Tab", metaKey: true },
      { key: "Escape" },
    ]) {
      const event = new KeyboardEvent("keydown", { ...init, bubbles: true, cancelable: true });
      before.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }

    const handled = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    handled.preventDefault();
    before.dispatchEvent(handled);
    expect(document.activeElement).toBe(before);
    stop();
  });

  it("removes its listeners when the stop ends", async () => {
    const { before, target, popup, first } = buildTour();
    const stop = startCoachMarkStop(target, ref(popup), ref(first), true);
    stop();
    await nextTick();
    before.focus();
    const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    before.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });
});
