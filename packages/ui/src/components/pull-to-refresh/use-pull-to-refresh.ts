import {
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from "vue";

import { isElement, ownerWindow } from "../../lib/owner-window";
import {
  DEFAULT_PULL_GESTURE_CONFIG,
  IDLE_PULL_GESTURE,
  PULL_TO_REFRESH_IGNORE_SELECTOR,
  PULL_TO_REFRESH_LONG_PRESS_MS,
  pullProgress,
  pullState,
  stepPullGesture,
  type PullGesture,
  type PullGestureEvent,
  type PullToRefreshState,
} from "./pull-to-refresh-gesture";

export const PULL_TO_REFRESH_POINTER_QUERY = "(pointer: coarse)";

export type PullToRefreshPlatform = "default" | "android";

export function detectPullToRefreshPlatform(view?: Window): PullToRefreshPlatform {
  const navigatorValue =
    view?.navigator ?? (typeof navigator === "undefined" ? undefined : navigator);
  if (!navigatorValue) return "default";
  const hints = (navigatorValue as Navigator & { userAgentData?: { platform?: string } })
    .userAgentData;
  if (hints?.platform) return hints.platform === "Android" ? "android" : "default";
  return /\bAndroid\b/i.test(navigatorValue.userAgent) ? "android" : "default";
}

const PULL_TO_REFRESH_HAPTIC_MS = 10;

function hapticTick(element: Element) {
  const navigatorValue = ownerWindow(element).navigator;
  if (typeof navigatorValue.vibrate === "function") {
    navigatorValue.vibrate(PULL_TO_REFRESH_HAPTIC_MS);
  }
}

export type UsePullToRefreshOptions = {
  onRefresh: () => Promise<unknown>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  threshold?: MaybeRefOrGetter<number | undefined>;
  maxDistance?: MaybeRefOrGetter<number | undefined>;
  holdDistance?: MaybeRefOrGetter<number | undefined>;
  platform?: MaybeRefOrGetter<PullToRefreshPlatform | undefined>;
};

export type PullToRefresh = {
  state: PullToRefreshState;
  distance: number;
  progress: number;
  platform: PullToRefreshPlatform;
};

function ignoredTarget(target: EventTarget | null) {
  return isElement(target) && target.closest(PULL_TO_REFRESH_IGNORE_SELECTOR) !== null;
}

function pointerQuery(element: Element) {
  const view = ownerWindow(element);
  return typeof view.matchMedia === "function"
    ? view.matchMedia(PULL_TO_REFRESH_POINTER_QUERY)
    : null;
}

export function usePullToRefresh(
  scrollRef: Ref<HTMLElement | null>,
  options: UsePullToRefreshOptions,
): Ref<PullToRefresh> {
  const gesture = ref<PullGesture>({ ...IDLE_PULL_GESTURE });
  const currentPlatform = () =>
    toValue(options.platform) ??
    detectPullToRefreshPlatform(scrollRef.value ? ownerWindow(scrollRef.value) : undefined);
  const result = ref<PullToRefresh>({
    state: "idle",
    distance: 0,
    progress: 0,
    platform: currentPlatform(),
  });
  const coarse = ref(false);
  let cleanup: (() => void) | null = null;
  let detachMedia: (() => void) | null = null;
  let mediaElement: Element | null = null;

  function syncResult() {
    const state = pullState(gesture.value);
    const distance = state === "idle" ? 0 : gesture.value.distance;
    result.value = {
      state,
      distance,
      progress:
        state === "refreshing" || gesture.value.armed
          ? 1
          : pullProgress(distance, toValue(options.threshold)),
      platform: currentPlatform(),
    };
  }

  function bindMedia(element: Element | null) {
    if (element === mediaElement && detachMedia) return;
    detachMedia?.();
    detachMedia = null;
    mediaElement = element;
    if (!element) {
      coarse.value = false;
      return;
    }
    const media = pointerQuery(element);
    if (!media) {
      coarse.value = false;
      return;
    }
    coarse.value = media.matches;
    const onChange = () => {
      coarse.value = media.matches;
    };
    media.addEventListener("change", onChange);
    detachMedia = () => media.removeEventListener("change", onChange);
  }

  function attach() {
    cleanup?.();
    cleanup = null;
    const element = scrollRef.value;
    bindMedia(element);
    const platform = currentPlatform();
    syncResult();
    if (!element || !coarse.value || toValue(options.disabled ?? false)) return;

    const config = {
      threshold: toValue(options.threshold) ?? DEFAULT_PULL_GESTURE_CONFIG.threshold,
      maxDistance: toValue(options.maxDistance) ?? DEFAULT_PULL_GESTURE_CONFIG.maxDistance,
      holdDistance: toValue(options.holdDistance) ?? DEFAULT_PULL_GESTURE_CONFIG.holdDistance,
      latch: platform !== "android",
    };
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    let live = true;

    const dispatch = (event: PullGestureEvent, native?: Event) => {
      const next = stepPullGesture(gesture.value, event, config);
      if (next.preventDefault && native?.cancelable) native.preventDefault();
      if (next.gesture !== gesture.value) {
        gesture.value = next.gesture;
        syncResult();
      }
      if (next.gesture.phase !== "tracking") clearTimeout(holdTimer);
      if (next.armed && platform === "android") hapticTick(element);
      if (next.refresh) {
        const settle = () => {
          if (live) dispatch({ type: "settle" });
        };
        let pending: Promise<unknown>;
        try {
          pending = Promise.resolve(options.onRefresh());
        } catch (error) {
          pending = Promise.reject(error);
        }
        void pending.then(settle, settle);
      }
    };

    const atTop = () => element.scrollTop <= 0;
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      dispatch({
        type: "start",
        x: touch?.clientX ?? 0,
        y: touch?.clientY ?? 0,
        fingers: event.touches.length,
        atTop: atTop(),
        ignored: ignoredTarget(event.target),
      });
      if (gesture.value.phase === "tracking") {
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => dispatch({ type: "hold" }), PULL_TO_REFRESH_LONG_PRESS_MS);
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.defaultPrevented && gesture.value.phase === "tracking") {
        dispatch({ type: "cancel" });
        return;
      }
      const touch = event.touches[0];
      dispatch(
        {
          type: "move",
          x: touch?.clientX ?? 0,
          y: touch?.clientY ?? 0,
          fingers: event.touches.length,
          atTop: atTop(),
        },
        event,
      );
    };
    const onTouchEnd = () => dispatch({ type: "end" });
    const onCancel = () => dispatch({ type: "cancel" });

    const previousOverscroll = element.style.overscrollBehaviorY;
    element.style.overscrollBehaviorY = "contain";
    element.addEventListener("touchstart", onTouchStart, { passive: true });
    element.addEventListener("touchmove", onTouchMove, { passive: false });
    element.addEventListener("touchend", onTouchEnd, { passive: true });
    element.addEventListener("touchcancel", onCancel, { passive: true });
    element.addEventListener("contextmenu", onCancel);
    element.addEventListener("dragstart", onCancel);

    cleanup = () => {
      live = false;
      clearTimeout(holdTimer);
      element.style.overscrollBehaviorY = previousOverscroll;
      element.removeEventListener("touchstart", onTouchStart);
      element.removeEventListener("touchmove", onTouchMove);
      element.removeEventListener("touchend", onTouchEnd);
      element.removeEventListener("touchcancel", onCancel);
      element.removeEventListener("contextmenu", onCancel);
      element.removeEventListener("dragstart", onCancel);
      gesture.value = { ...IDLE_PULL_GESTURE };
      syncResult();
    };
  }

  onMounted(attach);
  watch(
    () => [
      scrollRef.value,
      coarse.value,
      toValue(options.disabled ?? false),
      toValue(options.threshold),
      toValue(options.maxDistance),
      toValue(options.holdDistance),
      toValue(options.platform),
    ],
    attach,
  );
  onBeforeUnmount(() => {
    detachMedia?.();
    cleanup?.();
  });
  return result;
}
