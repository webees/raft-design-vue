import {
  DRAG_AUTO_SCROLL_ZONE_PX,
  DRAG_SETTLE,
  MOUSE_DRAG_DISTANCE_PX,
  TOUCH_DRAG_DISTANCE_PX,
  TOUCH_DRAG_HOLD_MS,
  TOUCH_DRAG_TOLERANCE_PX,
} from "./drag-constants";
import { holdEscape, releaseEscape } from "./drag-escape";
import { isElement, ownerDocument, ownerWindow } from "./owner-window";

export type DragId = string | number;
export type DragPoint = { x: number; y: number };
type DragPlacement = "before" | "after";

export type DragData = Record<string, unknown>;

export interface DraggableRegistration {
  data: DragData;
  disabled?: boolean;
  element: HTMLElement;
  id: DragId;
}

export interface DroppableRegistration {
  accept?: (active: DragData) => boolean;
  data: DragData;
  disabled?: boolean;
  element: HTMLElement;
  id: DragId;
}

export interface DragOverState {
  data: DragData;
  id: DragId;
  placement: DragPlacement | null;
  rect: DOMRect;
}

export interface DragSession {
  activatorEvent?: Event | null;
  data: DragData;
  delta: DragPoint;
  id: DragId;
  keyboard: boolean;
  over: DragOverState | null;
  pointer: DragPoint;
  rect: DOMRect;
}

export type DragEndReason = "drop" | "cancel";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function reducedMotion(view: Window | null) {
  return typeof view?.matchMedia === "function" && view.matchMedia(REDUCED_MOTION).matches;
}

/** The lifecycle callbacks every drag host accepts. */
export interface DragLifecycleProps {
  onDragCancel?: (session: DragSession) => void;
  onDragEnd?: (session: DragSession, reason: DragEndReason) => void;
  onDragMove?: (session: DragSession) => void;
  onDragOver?: (session: DragSession) => void;
  onDragStart?: (session: DragSession) => void;
}

export interface DragEngineOptions extends DragLifecycleProps {
  /** Sensor thresholds; `useDragSensors` builds these from the same tokens. */
  activation?: DragActivationOptions | (() => DragActivationOptions | undefined);
  /** Scroll the nearest scroller and page while dragging. @default true */
  autoScroll?: boolean | (() => boolean);
  canDrop?: (active: DragData, over: DragData) => boolean;
  disabled?: () => boolean;
}

interface DragActivationOptions {
  mouseDistance?: number;
  touchDistance?: number;
  touchHoldMs?: number;
  touchTolerance?: number;
}

function pointOf(event: PointerEvent): DragPoint {
  return { x: event.clientX, y: event.clientY };
}

function touchPoint(event: TouchEvent): DragPoint | null {
  const touch = event.changedTouches.item(0) ?? event.touches.item(0);
  return touch ? { x: touch.clientX, y: touch.clientY } : null;
}

function rectCenter(rect: DOMRect): DragPoint {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function distance(a: DragPoint, b: DragPoint) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function scrollableAncestor(element: Element | null, view: Window): Element | null {
  let node = element?.parentElement ?? null;
  while (node) {
    const style = view.getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight) return node;
    node = node.parentElement;
  }
  return null;
}

function windowOfElement(element: unknown): Window | null {
  if (isElement(element)) return ownerWindow(element);
  return typeof window === "undefined" ? null : window;
}

function documentOfElement(element: unknown): Document | null {
  if (isElement(element)) return ownerDocument(element);
  return typeof document === "undefined" ? null : document;
}

export function createDragEngine(options: DragEngineOptions = {}) {
  function activation() {
    const configured =
      typeof options.activation === "function" ? options.activation() : options.activation;
    return {
      mouseDistance: configured?.mouseDistance ?? MOUSE_DRAG_DISTANCE_PX,
      touchDistance: configured?.touchDistance ?? TOUCH_DRAG_DISTANCE_PX,
      touchHoldMs: configured?.touchHoldMs ?? TOUCH_DRAG_HOLD_MS,
      touchTolerance: configured?.touchTolerance ?? TOUCH_DRAG_TOLERANCE_PX,
    };
  }
  const active = shallowRef<DragSession | null>(null);
  /** Survives the drop so the lift can glide home before it unmounts. */
  const settling = shallowRef<{ reason: DragEndReason; session: DragSession } | null>(null);
  let settleTimer: number | null = null;
  let settleWindow: Window | null = null;
  let autoFrame: number | null = null;
  let autoWindow: Window | null = null;
  let measureObserver: ResizeObserver | null = null;
  let measureFrame: number | null = null;
  let measureWindow: Window | null = null;
  const message = ref("");

  function stopMeasureObserver() {
    measureObserver?.disconnect();
    measureObserver = null;
    if (measureFrame !== null && measureWindow) {
      measureWindow.cancelAnimationFrame(measureFrame);
    }
    measureFrame = null;
    measureWindow = null;
  }

  const draggables = new Map<Element, DraggableRegistration>();
  const droppables = new Map<Element, DroppableRegistration>();

  let start: {
    activatorEvent: Event;
    point: DragPoint;
    registration: DraggableRegistration;
    pointerId: number;
  } | null = null;
  let holdTimer: number | null = null;
  let holdWindow: Window | null = null;
  let listenWindow: Window | null = null;
  let listening: "pointer" | "touch" | null = null;
  let keyboardWindow: Window | null = null;
  let keyboardDocument: Document | null = null;
  let interactionDocument: Document | null = null;
  let escapeWindow: Window | null = null;
  let started = false;
  let armed = false;
  let lastOverKey = "";
  let previousUserSelect: string | null = null;
  let previousCursor: string | null = null;

  function registerDraggable(registration: DraggableRegistration) {
    draggables.set(registration.element, registration);
    return () => draggables.delete(registration.element);
  }

  function registerDroppable(registration: DroppableRegistration) {
    droppables.set(registration.element, registration);
    return () => droppables.delete(registration.element);
  }

  function announce(text: string) {
    message.value = text;
  }

  function droppablesList() {
    return [...droppables.values()].filter((entry) => !entry.disabled && entry.element.isConnected);
  }

  function resolveOver(session: DragSession): DragOverState | null {
    const candidates = droppablesList();
    if (candidates.length === 0) return null;

    const accepts = (entry: DroppableRegistration) =>
      entry.accept?.(session.data) !== false &&
      (options.canDrop?.(session.data, entry.data) ?? true);
    let target: DroppableRegistration | undefined;
    const hit = documentOfElement(session.data.element)?.elementFromPoint(
      session.pointer.x,
      session.pointer.y,
    );
    const closest = hit?.closest<HTMLElement>("[data-drag-droppable]");
    if (closest) target = droppables.get(closest);

    if (!target || target.disabled || !accepts(target)) {
      const pointer = session.pointer;
      let best = Infinity;
      for (const entry of candidates) {
        if (!accepts(entry)) continue;
        const rect = entry.element.getBoundingClientRect();
        const center = rectCenter(rect);
        const score = distance(pointer, center) - rect.width * 0.0001;
        if (score < best) {
          best = score;
          target = entry;
        }
      }
    }

    if (!target) return null;
    if (!accepts(target)) return null;

    const rect = target.element.getBoundingClientRect();
    const placement: DragPlacement =
      session.pointer.y < rect.top + rect.height / 2 ? "before" : "after";
    return { data: target.data, id: target.id, placement, rect };
  }

  function updateAutoScroll(session: DragSession) {
    const view = windowOfElement(session.data.element);
    if (!view) return;
    const { x, y } = session.pointer;
    const element = isElement(session.data.element) ? session.data.element : null;
    const scroller = scrollableAncestor(element, view);
    const deltaY =
      y < DRAG_AUTO_SCROLL_ZONE_PX ? -12 : y > view.innerHeight - DRAG_AUTO_SCROLL_ZONE_PX ? 12 : 0;
    const deltaX =
      x < DRAG_AUTO_SCROLL_ZONE_PX ? -12 : x > view.innerWidth - DRAG_AUTO_SCROLL_ZONE_PX ? 12 : 0;
    if (!deltaY && !deltaX) return;
    if (scroller) scroller.scrollBy({ top: deltaY, left: deltaX });
    else view.scrollBy({ top: deltaY, left: deltaX });
  }

  function advance(point: DragPoint, event?: Event) {
    const session = active.value;
    if (!session || !start) return;
    if (event?.cancelable) event.preventDefault();
    session.pointer = point;
    session.delta = { x: point.x - start.point.x, y: point.y - start.point.y };
    session.over = resolveOver(session);
    // `active` is a shallowRef: replace the object so consumers re-render.
    active.value = { ...session };
    options.onDragMove?.(session);
    const overKey = session.over ? `${session.over.id}:${session.over.placement}` : "";
    if (overKey !== lastOverKey) {
      lastOverKey = overKey;
      options.onDragOver?.(session);
    }
    const doc = documentOfElement(session.data.element);
    if (doc) doc.documentElement.style.cursor = "grabbing";
  }

  function move(event: PointerEvent) {
    if (!start || event.pointerId !== start.pointerId) return;
    const point = pointOf(event);
    if (!started) {
      if (distance(point, start.point) < activation().mouseDistance) return;
      begin();
    }
    advance(point, event);
  }

  function sessionFor(
    registration: DraggableRegistration,
    keyboard: boolean,
    pointer?: { x: number; y: number },
    activatorEvent: Event | null = null,
  ): DragSession {
    const rect = registration.element.getBoundingClientRect();
    return {
      activatorEvent,
      data: { ...registration.data, element: registration.element },
      delta: { x: 0, y: 0 },
      id: registration.id,
      keyboard,
      over: null,
      pointer: pointer ?? rectCenter(rect),
      rect,
    };
  }

  function restoreInteractionStyles() {
    if (interactionDocument) {
      if (previousUserSelect !== null) {
        interactionDocument.body.style.userSelect = previousUserSelect;
      }
      if (previousCursor !== null) {
        interactionDocument.documentElement.style.cursor = previousCursor;
      }
    }
    if (previousUserSelect !== null) {
      previousUserSelect = null;
    }
    if (previousCursor !== null) {
      previousCursor = null;
    }
    interactionDocument = null;
  }

  function clearSettle() {
    if (settleTimer !== null && settleWindow) settleWindow.clearTimeout(settleTimer);
    settleTimer = null;
    settleWindow = null;
  }

  function clearHold() {
    if (holdTimer !== null && holdWindow) holdWindow.clearTimeout(holdTimer);
    holdTimer = null;
    holdWindow = null;
  }

  function autoScrollEnabled() {
    return typeof options.autoScroll === "function"
      ? options.autoScroll()
      : options.autoScroll !== false;
  }

  function stopAutoScroll() {
    if (autoFrame !== null && autoWindow) autoWindow.cancelAnimationFrame(autoFrame);
    autoFrame = null;
    autoWindow = null;
  }

  function startAutoScroll() {
    stopAutoScroll();
    const session = active.value;
    if (!session || session.keyboard || !autoScrollEnabled()) return;
    const view = windowOfElement(session.data.element);
    if (!view || typeof view.requestAnimationFrame !== "function") return;
    autoWindow = view;
    const tick = () => {
      if (autoWindow !== view) return;
      const current = active.value;
      if (!current || current.keyboard || !autoScrollEnabled()) {
        stopAutoScroll();
        return;
      }
      updateAutoScroll(current);
      autoFrame = view.requestAnimationFrame(tick);
    };
    autoFrame = view.requestAnimationFrame(tick);
  }

  function begin() {
    if (!start) return;
    clearSettle();
    settling.value = null;
    started = true;
    const { registration } = start;
    const view = ownerWindow(registration.element);
    const doc = view.document;
    const session = sessionFor(registration, false, start.point, start.activatorEvent);
    active.value = session;
    if (typeof view.ResizeObserver !== "undefined") {
      stopMeasureObserver();
      measureObserver = new view.ResizeObserver(() => {
        if (measureFrame !== null) return;
        measureWindow = view;
        measureFrame = view.requestAnimationFrame(() => {
          measureFrame = null;
          measureWindow = null;
          const current = active.value;
          if (!current || !registration.element.isConnected) return;
          active.value = { ...current, rect: registration.element.getBoundingClientRect() };
        });
      });
      measureObserver.observe(registration.element);
    }
    interactionDocument = doc;
    previousUserSelect = doc.body.style.userSelect;
    previousCursor = doc.documentElement.style.cursor;
    doc.body.style.userSelect = "none";
    doc.documentElement.style.cursor = "grabbing";
    grabEscape(view);
    startAutoScroll();
    options.onDragStart?.(session);
  }

  function end(point: DragPoint | null, reason: DragEndReason) {
    const session = active.value;
    dropEscape();
    releaseKeyboardWindow();
    if (session && reason === "drop" && point) {
      session.pointer = point;
      session.over = resolveOver(session);
      active.value = { ...session };
    }
    cleanup();
    stopMeasureObserver();
    active.value = null;
    lastOverKey = "";
    restoreInteractionStyles();
    if (!session) return;
    finish(session, reason);
  }

  function finish(session: DragSession, reason: DragEndReason) {
    if (!reducedMotion(windowOfElement(session.data.element))) settle(session, reason);
    if (reason === "drop" && session.over) options.onDragEnd?.(session, "drop");
    else options.onDragCancel?.(session);
  }

  function settle(session: DragSession, reason: DragEndReason) {
    clearSettle();
    const view = windowOfElement(session.data.element);
    if (!view) return;
    settling.value = { reason, session };
    settleWindow = view;
    settleTimer = view.setTimeout(() => {
      settling.value = null;
      settleTimer = null;
      settleWindow = null;
    }, DRAG_SETTLE.duration + 32);
  }

  function cancel() {
    end(null, "cancel");
  }

  function remeasure() {
    const session = active.value;
    if (!session) return;
    session.over = resolveOver(session);
    active.value = { ...session };
    const overKey = session.over ? `${session.over.id}:${session.over.placement}` : "";
    if (overKey === lastOverKey) return;
    lastOverKey = overKey;
    options.onDragOver?.(session);
  }

  /** The drag's own token: every escape guard keys its hold by it. */
  const escapeToken = {};
  const grabEscape = (view: Window) => {
    escapeWindow = view;
    holdEscape(view, escapeToken, cancel);
  };
  const dropEscape = () => {
    releaseEscape(escapeWindow, escapeToken);
    escapeWindow = null;
  };

  const pointerListeners = {
    move: (event: Event) => move(event as PointerEvent),
    up: (event: Event) => {
      const pointerEvent = event as PointerEvent;
      if (start && pointerEvent.pointerId !== start.pointerId) return;
      if (event.type === "pointercancel") end(null, "cancel");
      else end(pointOf(pointerEvent), "drop");
    },
    key: (event: Event) => {
      if ((event as KeyboardEvent).key === "Escape") {
        event.preventDefault();
        cancel();
      }
    },
    blur: () => cancel(),
    resize: () => cancel(),
  };

  const touchListeners = {
    start: (event: Event) => {
      if (!start || (event as TouchEvent).touches.length <= 1) return;
      if (started) end(null, "cancel");
      else cleanup();
    },
    move: (event: Event) => {
      if (!start) return;
      const touchEvent = event as TouchEvent;
      if (touchEvent.touches.length > 1) {
        if (started) end(null, "cancel");
        else cleanup();
        return;
      }
      const point = touchPoint(touchEvent);
      if (!point) return;
      if (!started) {
        const thresholds = activation();
        if (!armed) {
          if (distance(point, start.point) > thresholds.touchTolerance) cleanup();
          return;
        }
        if (touchEvent.cancelable) touchEvent.preventDefault();
        if (distance(point, start.point) < thresholds.touchDistance) return;
        begin();
      } else if (touchEvent.cancelable) {
        touchEvent.preventDefault();
      }
      advance(point, touchEvent);
    },
    end: (event: Event) => {
      if (!start) return;
      if (!started) {
        cleanup();
        return;
      }
      end(touchPoint(event as TouchEvent) ?? start.point, "drop");
    },
    cancel: () => {
      if (!start) return;
      if (started) end(null, "cancel");
      else cleanup();
    },
    key: pointerListeners.key,
    blur: pointerListeners.blur,
    resize: pointerListeners.resize,
  };

  const keyboardListeners = {
    resize: () => {
      if (active.value?.keyboard) cancel();
    },
    visibility: () => {
      if (active.value?.keyboard && keyboardDocument?.visibilityState === "hidden") cancel();
    },
  };

  function releaseKeyboardWindow() {
    if (!keyboardWindow) return;
    keyboardWindow.removeEventListener("resize", keyboardListeners.resize);
    keyboardDocument?.removeEventListener("visibilitychange", keyboardListeners.visibility);
    keyboardWindow = null;
    keyboardDocument = null;
  }

  function bindKeyboardWindow(view: Window) {
    releaseKeyboardWindow();
    keyboardWindow = view;
    keyboardDocument = view.document;
    view.addEventListener("resize", keyboardListeners.resize);
    view.document.addEventListener("visibilitychange", keyboardListeners.visibility);
  }

  function cleanup() {
    clearHold();
    stopAutoScroll();
    start = null;
    started = false;
    armed = false;
    const view = listenWindow;
    listenWindow = null;
    if (!view) return;
    if (listening === "touch") {
      view.removeEventListener("touchstart", touchListeners.start);
      view.removeEventListener("touchmove", touchListeners.move);
      view.removeEventListener("touchend", touchListeners.end);
      view.removeEventListener("touchcancel", touchListeners.cancel);
    } else {
      view.removeEventListener("pointermove", pointerListeners.move);
      view.removeEventListener("pointerup", pointerListeners.up);
      view.removeEventListener("pointercancel", pointerListeners.up);
    }
    listening = null;
    view.removeEventListener("keydown", pointerListeners.key, true);
    view.removeEventListener("blur", pointerListeners.blur);
    view.removeEventListener("resize", pointerListeners.resize);
  }

  function startPointer(event: PointerEvent, registration: DraggableRegistration) {
    if (active.value || start || options.disabled?.() || registration.disabled) return;
    if (event.isPrimary === false) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (
      isElement(event.target) &&
      event.target.closest("input, textarea, select, [contenteditable]")
    )
      return;
    const view = ownerWindow(registration.element);
    start = {
      activatorEvent: event,
      point: pointOf(event),
      registration,
      pointerId: event.pointerId,
    };
    started = false;
    armed = false;
    listenWindow = view;
    holdWindow = view;
    listening = event.pointerType === "touch" ? "touch" : "pointer";
    if (listening === "touch") {
      view.addEventListener("touchstart", touchListeners.start);
      view.addEventListener("touchmove", touchListeners.move, { passive: false });
      view.addEventListener("touchend", touchListeners.end);
      view.addEventListener("touchcancel", touchListeners.cancel);
    } else {
      view.addEventListener("pointermove", pointerListeners.move, { passive: false });
      view.addEventListener("pointerup", pointerListeners.up);
      view.addEventListener("pointercancel", pointerListeners.up);
    }
    view.addEventListener("keydown", pointerListeners.key, true);
    view.addEventListener("blur", pointerListeners.blur);
    view.addEventListener("resize", pointerListeners.resize);
    if (event.pointerType === "touch") {
      holdTimer = view.setTimeout(() => {
        holdTimer = null;
        holdWindow = null;
        armed = true;
      }, activation().touchHoldMs);
    }
  }

  const keyboard = {
    start(registration: DraggableRegistration, activatorEvent: Event | null = null) {
      if (active.value || start || options.disabled?.() || registration.disabled) return;
      clearSettle();
      settling.value = null;
      const session = sessionFor(registration, true, undefined, activatorEvent);
      active.value = session;
      const view = ownerWindow(registration.element);
      bindKeyboardWindow(view);
      grabEscape(view);
      stopAutoScroll();
      options.onDragStart?.(session);
    },
    move(direction: "up" | "down" | "left" | "right") {
      const session = active.value;
      if (!session?.keyboard) return;
      // The dragged item is a droppable too (it can be dropped back home) but
      // a keyboard step must land on a *sibling*: with identical or missing
      // rects, keeping it in the list would make the first arrow a no-op.
      const candidates = droppablesList().filter(
        (entry) => entry.id !== session.id && (!entry.accept || entry.accept(session.data)),
      );
      if (candidates.length === 0) return;
      const rects = candidates.map((entry) => ({
        entry,
        rect: entry.element.getBoundingClientRect(),
      }));
      let next: { entry: DroppableRegistration; rect: DOMRect } | undefined;
      if (direction === "up" || direction === "down") {
        const sorted = [...rects].sort((a, b) => a.rect.top - b.rect.top);
        const current = session.over?.id;
        const index = sorted.findIndex((item) => item.entry.id === current);
        const step = direction === "up" ? -1 : 1;
        next = sorted[Math.max(0, Math.min(sorted.length - 1, index + step))] ?? sorted[0];
      } else {
        const sorted = [...rects].sort((a, b) => a.rect.left - b.rect.left);
        const current = session.over?.id;
        const index = sorted.findIndex((item) => item.entry.id === current);
        const step = direction === "left" ? -1 : 1;
        next = sorted[Math.max(0, Math.min(sorted.length - 1, index + step))] ?? sorted[0];
      }
      if (!next) return;
      session.over = {
        data: next.entry.data,
        id: next.entry.id,
        placement: "before",
        rect: next.rect,
      };
      session.pointer = rectCenter(next.rect);
      active.value = { ...session };
      options.onDragOver?.(session);
      options.onDragMove?.(session);
    },
    drop() {
      const session = active.value;
      if (!session?.keyboard) return;
      end(null, session.over ? "drop" : "cancel");
    },
    cancel,
  };

  if (getCurrentInstance()) {
    onBeforeUnmount(() => {
      cleanup();
      releaseKeyboardWindow();
      stopMeasureObserver();
      active.value = null;
      restoreInteractionStyles();
      clearSettle();
      clearHold();
      dropEscape();
    });
  }

  return {
    active,
    announce,
    cancel,
    droppables,
    draggables,
    keyboard,
    message,
    registerDraggable,
    registerDroppable,
    remeasure,
    settling,
    startPointer,
  };
}

export type DragEngine = ReturnType<typeof createDragEngine>;
