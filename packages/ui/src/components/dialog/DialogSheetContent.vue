<script setup lang="ts">
import { toElement } from "../../lib/dom";
import { isElement } from "../../lib/owner-window";
import { usePortalWindowRef } from "../../lib/portal-container";
import { useMobileViewport } from "../../lib/use-mobile-viewport";
import { useSoftKeyboard } from "../../lib/use-soft-keyboard";
import DialogContent from "./DialogContent.vue";
import { DialogSheetProvider, dialogSheet, dialogSheetSurfaceKey } from "./dialog-sheet-context";

defineOptions({ name: "RaftDialogSheetContent", inheritAttrs: false });

const props = defineProps<{
  /** Draw as a sheet even on a desktop (tests, a tablet app). Defaults to the phone breakpoint. */
  sheet?: boolean;
}>();

const portalWindow = usePortalWindowRef();
const phone = useMobileViewport(portalWindow);
const sheet = computed(() => props.sheet ?? phone.value);
const popup = ref<unknown>(null);
const popupElement = computed(
  () => toElement(popup.value) ?? toElement((popup.value as { el?: unknown } | null)?.el),
);

provide(
  dialogSheetSurfaceKey,
  computed(() => sheet.value),
);

const styles = dialogSheet();
const contentClass = computed(() => (sheet.value ? styles.content() : undefined));
const overlayClass = computed(() => (sheet.value ? styles.overlay() : undefined));

// The sheet is docked to the bottom of the visual viewport, so the on-screen
// keyboard pushes it up instead of covering the field being typed into.
const keyboard = useSoftKeyboard(sheet, portalWindow);
const sheetBox = computed(() => {
  const up = keyboard.value;
  if (!up) return undefined;
  const room = Math.round(Math.min(up.height, up.windowHeight * 0.9));
  const bottom = up.windowHeight - (up.top + up.height);
  return { top: "auto", bottom: `${bottom}px`, maxHeight: `${room}px` };
});

const SHEET_HEIGHT_MS = 200;

let stopHeightMotion: (() => void) | null = null;
watch(
  [popupElement, sheet],
  ([element, isSheet]) => {
    stopHeightMotion?.();
    stopHeightMotion = null;
    const view = element?.ownerDocument.defaultView;
    if (!isSheet || !element || !view || typeof view.ResizeObserver === "undefined") return;
    const reduced = view.matchMedia?.("(prefers-reduced-motion: reduce)");
    let rest: { height: number; width: number; cap: string } | null = null;
    let moving: number | undefined;
    const measure = () => {
      const box = element.getBoundingClientRect();
      return {
        height: box.height,
        width: box.width,
        cap: view.getComputedStyle(element).maxHeight,
      };
    };
    const observer = new view.ResizeObserver(() => {
      if (moving !== undefined) return;
      const next = measure();
      const from = rest;
      rest = next;
      if (
        !from ||
        reduced?.matches ||
        element.hasAttribute("data-ending-style") ||
        from.width !== next.width ||
        from.cap !== next.cap ||
        Math.abs(from.height - next.height) < 1
      ) {
        return;
      }
      element.style.setProperty("--dialog-sheet-height", `${from.height}px`);
      element.getBoundingClientRect();
      element.style.setProperty("--dialog-sheet-height", `${next.height}px`);
      moving = view.setTimeout(() => {
        moving = undefined;
        element.style.removeProperty("--dialog-sheet-height");
        rest = { ...measure(), height: next.height };
      }, SHEET_HEIGHT_MS + 50);
    });
    observer.observe(element);
    stopHeightMotion = () => {
      observer.disconnect();
      if (moving !== undefined) view.clearTimeout(moving);
      element.style.removeProperty("--dialog-sheet-height");
    };
  },
  { flush: "post", immediate: true },
);
onBeforeUnmount(() => stopHeightMotion?.());

const PROBLEM_SELECTOR =
  "[role=alert], [data-slot=banner][data-status=warning], [data-slot=banner][data-status=destructive]";

let stopProblemObserver = () => {};
watch(
  [popupElement, sheet],
  ([element, isSheet]) => {
    stopProblemObserver();
    stopProblemObserver = () => {};
    const view = element?.ownerDocument.defaultView;
    if (!isSheet || !element || !view || typeof view.MutationObserver === "undefined") {
      return;
    }
    const observer = new view.MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!isElement(node)) continue;
          const problem = node.matches(PROBLEM_SELECTOR)
            ? node
            : node.querySelector(PROBLEM_SELECTOR);
          if (!problem) continue;
          problem.scrollIntoView?.({ block: "nearest" });
          return;
        }
      }
    });
    observer.observe(element, { childList: true, subtree: true });
    stopProblemObserver = () => observer.disconnect();
  },
  { flush: "post" },
);
onBeforeUnmount(() => stopProblemObserver());
</script>

<template>
  <DialogContent
    ref="popup"
    v-bind="$attrs"
    :class="contentClass"
    :overlay-class="overlayClass"
    :overlay-cover="sheet"
    :placement="sheet ? undefined : ($attrs.placement as 'top' | 'center' | undefined)"
    :style="[$attrs.style as string | Record<string, string> | undefined, sheetBox]"
    :data-sheet="sheet ? '' : undefined"
  >
    <DialogSheetProvider :sheet="sheet" :popup="popupElement">
      <slot />
    </DialogSheetProvider>
  </DialogContent>
</template>
