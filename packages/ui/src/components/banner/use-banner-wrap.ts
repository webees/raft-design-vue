import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import { isProduction } from "../../lib/env";
import { laidOutChildren } from "../../lib/laid-out-children";
import { ownerDocument, ownerWindow } from "../../lib/owner-window";

function lineCount(element: Element) {
  const view = ownerWindow(element);
  const lineHeight = Number.parseFloat(view.getComputedStyle(element).lineHeight);
  if (!(lineHeight > 0)) return 1;
  return Math.round(element.getBoundingClientRect().height / lineHeight);
}

function contentWidth(element: Element) {
  const range = ownerDocument(element).createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect().width;
}

function actionsWidth(action: Element) {
  const items = laidOutChildren(action);
  if (items.length === 0) return contentWidth(action);
  let start = Number.POSITIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  for (const item of items) {
    const box = item.getBoundingClientRect();
    start = Math.min(start, box.left);
    end = Math.max(end, box.right);
  }
  return end - start;
}

/**
 * The actions sit at the end of the last line of text only while that text
 * still fits beside them. When the text would wrap, `data-wrap` moves the
 * actions onto their own line.
 */
export function useBannerWrap(action: Ref<HTMLElement | null>) {
  const wraps = ref(false);
  let resizeObserver: ResizeObserver | undefined;
  let mutationObserver: MutationObserver | undefined;
  let fonts: FontFaceSet | undefined;
  let frame = 0;
  let frameWindow: Window | undefined;
  let live = true;

  function measure() {
    const element = action.value;
    const root = element?.parentElement;
    if (!element || !root) return;

    const text =
      root.querySelector(':scope > [data-slot="banner-description"]') ??
      root.querySelector(':scope > [data-slot="banner-title"]');
    if (!text) {
      wraps.value = false;
      return;
    }
    if (root.querySelector(":scope > [data-banner-close]")) {
      wraps.value = true;
      return;
    }
    const lines = lineCount(text);
    if (!element.hasAttribute("data-wrap")) {
      if (lines > 1) wraps.value = true;
      return;
    }
    if (lines > 1) return;
    const gap = Number.parseFloat(ownerWindow(root).getComputedStyle(root).columnGap) || 0;
    if (
      contentWidth(text) + actionsWidth(element) + gap + 1 <=
      text.getBoundingClientRect().width
    ) {
      wraps.value = false;
    }
  }

  function schedule() {
    const view = ownerWindow(action.value);
    frameWindow?.cancelAnimationFrame(frame);
    frameWindow = view;
    frame = view.requestAnimationFrame(measure);
  }

  onMounted(() => {
    const element = action.value;
    const root = element?.parentElement;
    if (!element || !root) return;
    if (!isProduction() && root.querySelector(":scope > [data-banner-close]")) {
      console.warn(
        "raft-ui: a Banner has both BannerAction and BannerClose. Use BannerClose only on a banner with no button; close one that has a button with a ghost Dismiss button in BannerAction.",
      );
    }
    const view = ownerWindow(element);
    const doc = ownerDocument(element);
    fonts = doc.fonts;
    measure();
    if (typeof view.ResizeObserver !== "undefined") {
      resizeObserver = new view.ResizeObserver(schedule);
      resizeObserver.observe(root);
      for (const child of root.children) resizeObserver.observe(child);
    }
    if (typeof view.MutationObserver !== "undefined") {
      mutationObserver = new view.MutationObserver(schedule);
      mutationObserver.observe(root, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
    void fonts?.ready.then(() => {
      if (live) schedule();
    });
    fonts?.addEventListener("loadingdone", schedule);
  });

  onBeforeUnmount(() => {
    live = false;
    frameWindow?.cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
    fonts?.removeEventListener("loadingdone", schedule);
  });

  return wraps;
}
