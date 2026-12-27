import { computed, onScopeDispose, ref, toValue, type MaybeRefOrGetter } from "vue";

import { isHTMLElement } from "./owner-window";
import { TAP_SLOP_PX } from "./tap-activation";

const TOUCH_PRESS_SLOP_PX = TAP_SLOP_PX;

const DISABLED = ':disabled, [aria-disabled="true"], [data-disabled]';

function nextFrame(run: () => void): () => void {
  if (typeof requestAnimationFrame === "function") {
    const id = requestAnimationFrame(run);
    return () => cancelAnimationFrame(id);
  }
  const id = setTimeout(run, 0);
  return () => clearTimeout(id);
}

export function useTouchPress(enabled: MaybeRefOrGetter<boolean>) {
  const pressed = ref(false);
  let stopListening = () => {};
  let cancelLift = () => {};

  function stop() {
    stopListening();
    stopListening = () => {};
  }

  function release() {
    cancelLift();
    cancelLift = () => {};
    stop();
    pressed.value = false;
  }

  onScopeDispose(() => {
    cancelLift();
    stop();
  });

  function onPointerDown(event: PointerEvent) {
    if (!toValue(enabled) || event.pointerType === "mouse" || !event.isPrimary) return;
    const target = event.currentTarget;
    if (!isHTMLElement(target) || target.matches(DISABLED)) return;
    cancelLift();
    stop();
    const { pointerId, clientX, clientY } = event;
    const doc = target.ownerDocument;
    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== pointerId) return;
      if (Math.hypot(move.clientX - clientX, move.clientY - clientY) > TOUCH_PRESS_SLOP_PX) {
        release();
      }
    };
    const onLift = (up: PointerEvent) => {
      if (up.pointerId !== pointerId) return;
      stop();
      cancelLift = nextFrame(() => {
        pressed.value = false;
      });
    };
    const onCancel = (cancel: PointerEvent) => {
      if (cancel.pointerId === pointerId) release();
    };
    doc.addEventListener("pointermove", onMove, true);
    doc.addEventListener("pointerup", onLift, true);
    doc.addEventListener("pointercancel", onCancel, true);
    stopListening = () => {
      doc.removeEventListener("pointermove", onMove, true);
      doc.removeEventListener("pointerup", onLift, true);
      doc.removeEventListener("pointercancel", onCancel, true);
    };
    pressed.value = true;
  }

  return {
    pressed: computed(() => toValue(enabled) && pressed.value),
    onPointerDown,
  };
}
