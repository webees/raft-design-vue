import { effectScope, nextTick, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useTouchPress } from "./touch-press";

function pointer(type: string, init: Partial<PointerEventInit> = {}): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    pointerId: 7,
    pointerType: "touch",
    isPrimary: true,
    clientX: 20,
    clientY: 30,
    ...init,
  });
}

describe("useTouchPress", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("holds a touch press until the next frame and cancels beyond the slop", () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
      frames.push(run);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => {
      frames[id - 1] = () => {};
    });
    const scope = effectScope();
    const enabled = ref(true);
    const button = document.createElement("button");
    document.body.append(button);
    const touch = scope.run(() => useTouchPress(enabled))!;
    button.addEventListener("pointerdown", touch.onPointerDown);

    button.dispatchEvent(pointer("pointerdown"));
    expect(touch.pressed.value).toBe(true);
    document.dispatchEvent(pointer("pointerup"));
    expect(touch.pressed.value).toBe(true);
    frames.shift()?.(0);
    expect(touch.pressed.value).toBe(false);

    button.dispatchEvent(pointer("pointerdown"));
    document.dispatchEvent(pointer("pointermove", { clientX: 31 }));
    expect(touch.pressed.value).toBe(false);

    button.dispatchEvent(pointer("pointerdown"));
    document.dispatchEvent(pointer("pointercancel"));
    expect(touch.pressed.value).toBe(false);

    enabled.value = false;
    button.dispatchEvent(pointer("pointerdown"));
    expect(touch.pressed.value).toBe(false);
    scope.stop();
  });

  it("ignores mouse, secondary and disabled pointers and validates pointer ids", () => {
    const scope = effectScope();
    const button = document.createElement("button");
    const disabled = document.createElement("button");
    disabled.setAttribute("aria-disabled", "true");
    document.body.append(button, disabled);
    const touch = scope.run(() => useTouchPress(true))!;
    button.addEventListener("pointerdown", touch.onPointerDown);
    disabled.addEventListener("pointerdown", touch.onPointerDown);

    button.dispatchEvent(pointer("pointerdown", { pointerType: "mouse" }));
    button.dispatchEvent(pointer("pointerdown", { isPrimary: false }));
    disabled.dispatchEvent(pointer("pointerdown"));
    expect(touch.pressed.value).toBe(false);

    button.dispatchEvent(pointer("pointerdown"));
    document.dispatchEvent(pointer("pointermove", { pointerId: 8, clientX: 80 }));
    document.dispatchEvent(pointer("pointerup", { pointerId: 8 }));
    expect(touch.pressed.value).toBe(true);
    document.dispatchEvent(pointer("pointercancel"));
    expect(touch.pressed.value).toBe(false);
    scope.stop();
  });

  it("accepts a target from another window", async () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    await nextTick();
    const foreignDocument = frame.contentDocument!;
    const button = foreignDocument.createElement("button");
    foreignDocument.body.append(button);
    const scope = effectScope();
    const touch = scope.run(() => useTouchPress(true))!;
    button.addEventListener("pointerdown", touch.onPointerDown);

    button.dispatchEvent(pointer("pointerdown"));
    expect(touch.pressed.value).toBe(true);
    scope.stop();
  });
});
