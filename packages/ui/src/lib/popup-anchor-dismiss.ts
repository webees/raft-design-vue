import {
  inject,
  provide,
  shallowRef,
  toValue,
  watch,
  type InjectionKey,
  type MaybeRefOrGetter,
} from "vue";

import { toElement } from "./dom";
import { ownerWindow } from "./owner-window";
import {
  findPopupAnchor,
  resolvePopupAnchor,
  watchVisualViewportPan,
  type PopupAnchor,
  type PopupVirtualAnchor,
} from "./popup-boundary";

export type PopupAnchorDismissMode = "close-on-gone" | "close-on-hidden";

interface PopupAnchorCloseContext {
  close(): void;
  closeAsOutsidePress?: (event: Event) => void;
}

const PopupAnchorCloseKey: InjectionKey<PopupAnchorCloseContext> = Symbol("RaftPopupAnchorClose");

export function providePopupAnchorClose(
  close: () => void,
  options: { closeAsOutsidePress?: (event: Event) => void } = {},
) {
  provide(PopupAnchorCloseKey, { close, ...options });
}

const contextElementOf = (anchor: PopupVirtualAnchor | null | undefined) =>
  anchor?.contextElement ?? null;

const asElement = (anchor: Element | PopupVirtualAnchor | null | undefined) =>
  anchor && "nodeType" in anchor ? (anchor as Element) : null;

const isOpen = (positioner: Element) =>
  positioner.hasAttribute("data-open") ||
  positioner.getAttribute("data-state") === "open" ||
  ownerWindow(positioner).getComputedStyle(positioner).display !== "none";

const hasRealViewport = (positioner: Element) => {
  const doc = positioner.ownerDocument.documentElement;
  return doc.clientWidth > 0 || doc.clientHeight > 0;
};

const anchorGone = (
  resolved: Element | PopupVirtualAnchor | null,
  tracked: Element | null,
): boolean => {
  if (resolved) {
    if ("nodeType" in resolved) {
      if (!resolved.isConnected) return true;
      const rect = resolved.getBoundingClientRect();
      return rect.right === rect.left && rect.bottom === rect.top;
    }
    const context = contextElementOf(resolved);
    if (context && !context.isConnected) return true;
    const rect = resolved.getBoundingClientRect();
    return rect.right === rect.left && rect.bottom === rect.top;
  }
  if (!tracked) return false;
  if (!tracked.isConnected) return true;
  const rect = tracked.getBoundingClientRect();
  return rect.right === rect.left && rect.bottom === rect.top;
};

/** Mirrors Base UI's `data-anchor-hidden`: a clipped or detached anchor hides its popup. */
const anchorHidden = (
  positioner: Element,
  resolved: Element | PopupVirtualAnchor | null,
  tracked: Element | null,
): boolean => {
  const anchor = resolved ?? tracked;
  if (!anchor) return false;
  const rect = anchor.getBoundingClientRect();
  if (rect.right === rect.left && rect.bottom === rect.top) return true;
  const element = "nodeType" in anchor ? anchor : contextElementOf(anchor);
  const doc = positioner.ownerDocument;
  const view = doc.defaultView;
  const viewport = view?.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;
  const right = left + (viewport?.width ?? view?.innerWidth ?? doc.documentElement.clientWidth);
  const bottom = top + (viewport?.height ?? view?.innerHeight ?? doc.documentElement.clientHeight);
  if (rect.right <= left || rect.left >= right || rect.bottom <= top || rect.top >= bottom) {
    return true;
  }
  for (let node = element?.parentElement; node; node = node.parentElement) {
    if (node === doc.documentElement) break;
    const style = view?.getComputedStyle(node);
    if (
      !style ||
      (style.overflow === "visible" &&
        style.overflowX === "visible" &&
        style.overflowY === "visible")
    ) {
      continue;
    }
    const clip = node.getBoundingClientRect();
    if (
      rect.right <= clip.left ||
      rect.left >= clip.right ||
      rect.bottom <= clip.top ||
      rect.top >= clip.bottom
    ) {
      return true;
    }
  }
  return false;
};

export function usePopupAnchorDismiss(
  anchor: MaybeRefOrGetter<PopupAnchor>,
  mode: PopupAnchorDismissMode,
) {
  const closeContext = inject(PopupAnchorCloseKey, null);
  const positioner = shallowRef<Element | null>(null);

  const setPositioner = (value: unknown) => {
    positioner.value = toElement(value);
  };

  watch(
    [positioner, () => toValue(anchor)],
    ([element, rawAnchor], _previous, onCleanup) => {
      const close = closeContext?.close;
      if (!element || !close) return;
      const doc = element.ownerDocument;
      const win = doc.defaultView;
      if (!win) return;
      let tracked: Element | null =
        asElement(resolvePopupAnchor(rawAnchor)) ?? findPopupAnchor(element);
      let dismissed = false;
      let panning = false;
      const finish = () => {
        if (dismissed) return;
        dismissed = true;
        close();
      };
      const check = () => {
        if (!isOpen(element)) {
          element.removeAttribute("data-anchor-hidden");
          return;
        }
        const explicit = resolvePopupAnchor(rawAnchor);
        const resolved = explicit ?? findPopupAnchor(element) ?? tracked;
        const context = contextElementOf(resolved as PopupVirtualAnchor | null);
        if (context?.isConnected) tracked = context;
        const trackedElement = tracked as Element | null;
        if (trackedElement && !trackedElement.isConnected) {
          finish();
          return;
        }

        const hidden =
          !panning && hasRealViewport(element) ? anchorHidden(element, resolved, tracked) : false;
        element.toggleAttribute("data-anchor-hidden", hidden);

        if (!hasRealViewport(element) || !hidden) return;
        const virtual = explicit !== null && !asElement(explicit);
        if (virtual) return;
        if (mode === "close-on-hidden" || anchorGone(resolved, trackedElement)) {
          finish();
        }
      };
      const resize =
        typeof win.ResizeObserver === "function" ? new win.ResizeObserver(check) : null;
      const resolved = resolvePopupAnchor(rawAnchor) ?? tracked;
      const anchorElement = resolved ? asElement(resolved) : null;
      const context = resolved && !anchorElement ? contextElementOf(resolved) : null;
      if (resize && anchorElement) resize.observe(anchorElement);
      if (resize && context) resize.observe(context);
      const mutations =
        typeof win.MutationObserver === "function"
          ? new win.MutationObserver(() => {
              tracked =
                asElement(resolvePopupAnchor(rawAnchor)) ?? findPopupAnchor(element) ?? tracked;
              check();
            })
          : null;
      mutations?.observe(doc.documentElement, {
        attributes: true,
        childList: true,
        subtree: true,
      });
      mutations?.observe(element, {
        attributes: true,
        attributeFilter: ["data-anchor-hidden", "data-open", "data-state", "data-side", "style"],
      });
      win.addEventListener("scroll", check, true);
      win.addEventListener("resize", check);
      const popupWindow = ownerWindow(element);
      const onBlur = (event: FocusEvent) => {
        if (event.target !== popupWindow || !isOpen(element)) return;
        const active = doc.activeElement;
        if (active?.localName !== "iframe" || element.contains(active)) return;
        if (closeContext?.closeAsOutsidePress) closeContext.closeAsOutsidePress(event);
        else close();
      };
      popupWindow.addEventListener("blur", onBlur);
      let frame = 0;
      const timer = win.setTimeout(() => {
        frame = win.requestAnimationFrame(() => {
          frame = 0;
          check();
        });
      }, 0);
      const stopPan = watchVisualViewportPan(win, (panned) => {
        panning = panned;
        check();
      });
      check();
      onCleanup(() => {
        stopPan();
        resize?.disconnect();
        mutations?.disconnect();
        win.clearTimeout(timer);
        if (frame) win.cancelAnimationFrame(frame);
        win.removeEventListener("scroll", check, true);
        win.removeEventListener("resize", check);
        popupWindow.removeEventListener("blur", onBlur);
        element.removeAttribute("data-anchor-hidden");
      });
    },
    { immediate: true, flush: "post" },
  );

  return setPositioner;
}
