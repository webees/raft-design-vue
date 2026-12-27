import { onBeforeUnmount, toValue, watch, type MaybeRefOrGetter } from "vue";

import { ownerWindow } from "./owner-window";

export type OverflowEdge = "start" | "end" | "both";

/** Which logical inline sides of a sideways scroller hide content. */
export function readOverflowEdge(el: HTMLElement): OverflowEdge | null {
  const max = el.scrollWidth - el.clientWidth;
  if (max <= 1) return null;
  const scrolled = Math.abs(el.scrollLeft);
  const start = scrolled > 1;
  const end = scrolled < max - 1;
  return start && end ? "both" : start ? "start" : end ? "end" : null;
}

export interface UseOverflowEdgesOptions {
  enabled?: MaybeRefOrGetter<boolean>;
  wheel?: MaybeRefOrGetter<boolean>;
  onChange?: (el: HTMLElement) => void;
}

/** Keeps `data-overflow` current on a strip that scrolls sideways. */
export function useOverflowEdges<E extends HTMLElement>({
  enabled = true,
  wheel = true,
  onChange,
}: UseOverflowEdgesOptions = {}): (el: E | null) => void {
  let current: E | null = null;
  let cleanup: (() => void) | undefined;

  const attach = (el: E | null) => {
    cleanup?.();
    cleanup = undefined;
    current = el;
    if (!el || !toValue(enabled)) return;
    const updateNow = () => {
      const edge = readOverflowEdge(el);
      if (edge) el.setAttribute("data-overflow", edge);
      else el.removeAttribute("data-overflow");
    };
    const view = ownerWindow(el);
    const ResizeObserverConstructor = view.ResizeObserver;
    const MutationObserverConstructor = view.MutationObserver;
    const resize =
      typeof ResizeObserverConstructor === "function"
        ? new ResizeObserverConstructor(updateNow)
        : null;
    const watchChildren = () => {
      if (!resize) return;
      resize.disconnect();
      resize.observe(el);
      for (const child of el.children) resize.observe(child);
    };
    const onContent = () => {
      watchChildren();
      onChange?.(el);
      updateNow();
    };
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const rtl = el.ownerDocument.defaultView?.getComputedStyle(el).direction === "rtl";
      const before = el.scrollLeft;
      el.scrollLeft += rtl ? -event.deltaY : event.deltaY;
      if (el.scrollLeft !== before) event.preventDefault();
    };
    onContent();
    el.addEventListener("scroll", updateNow, { passive: true });
    if (toValue(wheel)) el.addEventListener("wheel", onWheel, { passive: false });
    const mutations =
      typeof MutationObserverConstructor === "function"
        ? new MutationObserverConstructor(onContent)
        : null;
    mutations?.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["data-active", "hidden"],
    });
    cleanup = () => {
      el.removeEventListener("scroll", updateNow);
      el.removeEventListener("wheel", onWheel);
      resize?.disconnect();
      mutations?.disconnect();
      el.removeAttribute("data-overflow");
    };
  };

  watch(
    () => [toValue(enabled), toValue(wheel)] as const,
    () => attach(current),
  );
  onBeforeUnmount(() => cleanup?.());

  return attach;
}
