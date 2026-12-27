import { onScopeDispose } from "vue";

import { TOUCH_DRAG_HOLD_MS, TOUCH_DRAG_TOLERANCE_PX } from "../../lib/drag-constants";
import { isElement, ownerWindow } from "../../lib/owner-window";

const TOOLTIP_LONG_PRESS_MS = TOUCH_DRAG_HOLD_MS;
const TOOLTIP_TOUCH_SLOP_PX = TOUCH_DRAG_TOLERANCE_PX;
const TOOLTIP_RELEASE_CLOSE_MS = 1500;
export const LONG_PRESS_OWNER_ATTRIBUTE = "data-long-press-owner";
export const TOOLTIP_LONG_PRESS_ATTRIBUTE = "data-tooltip-long-press";

const LEAVE_HOLD_TO = `a[href], [${LONG_PRESS_OWNER_ATTRIBUTE}]`;
const ECHO_CLICK_MS = 800;

const insideOwner = (trigger: Element) =>
  trigger.closest(`[${LONG_PRESS_OWNER_ATTRIBUTE}]`) !== null;

interface Gesture {
  pointerId: number;
  x: number;
  y: number;
  wasOpen: boolean;
  hold: boolean;
  held: boolean;
  timer: number | undefined;
  window: Window & typeof globalThis;
}

export interface TooltipTouchOptions {
  readonly longPress: boolean | "auto";
  readonly tap: boolean;
  isOpen(): boolean;
  open(): void;
  close(): void;
}

export function useTooltipTouch(options: TooltipTouchOptions) {
  let gesture: Gesture | null = null;
  let closeTimer: number | undefined;
  let closeWindow: (Window & typeof globalThis) | undefined;
  let swallowClickUntil = 0;

  const letGo = () => {
    if (gesture?.timer !== undefined) gesture.window.clearTimeout(gesture.timer);
    gesture = null;
  };

  onScopeDispose(() => {
    letGo();
    if (closeTimer !== undefined) closeWindow?.clearTimeout(closeTimer);
    closeTimer = undefined;
    closeWindow = undefined;
    gesture = null;
  });

  const isOwnTouch = (event: PointerEvent) =>
    event.pointerType === "touch" && gesture?.pointerId === event.pointerId;

  return {
    onPointerDownCapture(event: PointerEvent) {
      if (event.pointerType !== "touch") return;
      letGo();
      if (!event.isPrimary) return;
      const target = event.currentTarget as HTMLElement;
      const touched = isElement(event.target) ? event.target : target;
      const win = ownerWindow(target);
      const hold =
        options.longPress === "auto" ? touched.closest(LEAVE_HOLD_TO) === null : options.longPress;
      if (!hold && !options.tap) return;
      if (closeTimer !== undefined) closeWindow?.clearTimeout(closeTimer);
      closeTimer = undefined;
      const next: Gesture = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        wasOpen: options.isOpen(),
        hold,
        held: false,
        timer: void 0,
        window: win,
      };
      if (hold) {
        next.timer = win.setTimeout(() => {
          if (gesture !== next || !target.isConnected) return;
          next.held = true;
          options.open();
        }, TOOLTIP_LONG_PRESS_MS);
      }
      gesture = next;
    },
    onTouchStart(event: TouchEvent) {
      if (options.longPress === true && insideOwner(event.currentTarget as Element)) {
        event.stopPropagation();
      }
    },
    onPointerMove(event: PointerEvent) {
      if (!gesture || gesture.held || !isOwnTouch(event)) return;
      if (
        Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > TOOLTIP_TOUCH_SLOP_PX
      ) {
        letGo();
      }
    },
    onPointerUp(event: PointerEvent) {
      if (!gesture || !isOwnTouch(event)) return;
      const current = gesture;
      letGo();
      if (current.held) {
        swallowClickUntil = event.timeStamp + ECHO_CLICK_MS;
        closeWindow = ownerWindow(event.currentTarget as Element);
        closeTimer = closeWindow.setTimeout(() => options.close(), TOOLTIP_RELEASE_CLOSE_MS);
        return;
      }
      if (!options.tap) return;
      if (current.wasOpen) options.close();
      else options.open();
    },
    onPointerCancel(event: PointerEvent) {
      if (!gesture || !isOwnTouch(event)) return;
      const held = gesture.held;
      letGo();
      if (held) {
        closeWindow = ownerWindow(event.currentTarget as Element);
        closeTimer = closeWindow.setTimeout(() => options.close(), TOOLTIP_RELEASE_CLOSE_MS);
      }
    },
    onTouchEnd(event: TouchEvent) {
      if (swallowClickUntil > 0 && event.timeStamp <= swallowClickUntil && event.cancelable) {
        event.preventDefault();
      }
    },
    onContextMenu(event: MouseEvent) {
      const holding = gesture?.hold === true;
      if (!holding && (swallowClickUntil === 0 || event.timeStamp > swallowClickUntil)) return;
      event.preventDefault();
      if (options.longPress === true && insideOwner(event.currentTarget as Element)) {
        event.stopPropagation();
      }
    },
    onClickCapture(event: MouseEvent) {
      if (swallowClickUntil === 0 || event.timeStamp > swallowClickUntil) return;
      swallowClickUntil = 0;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}
