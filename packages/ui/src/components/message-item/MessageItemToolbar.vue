<script setup lang="ts">
import { ownerWindow } from "../../lib/owner-window";
import { messageItem } from "./message-item.recipe";

defineOptions({ name: "RaftMessageItemToolbar", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const el = ref<HTMLElement | null>(null);

const TOOLBAR_WIDTH = "--mi-toolbar-width";
const FALLBACK_WIDTH = "164px";

const watched = new Map<HTMLElement, HTMLElement>();
let resizeObserver: ResizeObserver | null = null;

function writeWidth(toolbar: HTMLElement, row: HTMLElement) {
  row.style.setProperty(TOOLBAR_WIDTH, `${toolbar.offsetWidth}px`);
}

function hasOpenPopup(row: HTMLElement) {
  return row.hasAttribute("data-popup-open") || row.querySelector("[data-popup-open]") !== null;
}

function resized(entries: ResizeObserverEntry[]) {
  for (const entry of entries) {
    const target = entry.target as HTMLElement;
    const row = watched.get(target);
    if (row) writeWidth(target, row);
  }
}

function unwatch(toolbar: HTMLElement) {
  if (!watched.delete(toolbar)) return;
  resizeObserver?.unobserve(toolbar);
  if (watched.size > 0) return;
  resizeObserver?.disconnect();
  resizeObserver = null;
}

function watch(toolbar: HTMLElement, row: HTMLElement) {
  if (watched.has(toolbar)) return;
  writeWidth(toolbar, row);
  const view = ownerWindow(toolbar);
  if (typeof view.ResizeObserver === "undefined") return;
  for (const [other, otherRow] of watched) {
    if (!otherRow.matches(":hover, :focus-within") && !hasOpenPopup(otherRow)) unwatch(other);
  }
  resizeObserver ??= new view.ResizeObserver(resized);
  watched.set(toolbar, row);
  resizeObserver.observe(toolbar);
}

function verticalClip(element: HTMLElement): HTMLElement | null {
  const view = element.ownerDocument.defaultView;
  for (let node = element.parentElement; node; node = node.parentElement) {
    const overflowY = view?.getComputedStyle(node).overflowY;
    if (overflowY && overflowY !== "visible") return node;
  }
  return null;
}

function placeAboveContinuation(toolbar: HTMLElement, row: HTMLElement) {
  if (row.dataset.compact !== "true") {
    toolbar.removeAttribute("data-straddle");
    return;
  }
  const clip = verticalClip(row);
  const clipTop = clip ? clip.getBoundingClientRect().top + clip.clientTop : 0;
  const fits = row.getBoundingClientRect().top - toolbar.offsetHeight >= clipTop;
  toolbar.toggleAttribute("data-straddle", !fits);
}

function measureWidthOnShow(toolbar: HTMLElement) {
  const row = toolbar.closest<HTMLElement>("[data-message-item]");
  if (!row) return undefined;

  const show = () => {
    placeAboveContinuation(toolbar, row);
    watch(toolbar, row);
  };
  const pointerLeft = () => {
    if (!row.matches(":focus-within") && !hasOpenPopup(row)) unwatch(toolbar);
  };
  const focusLeft = (event: FocusEvent) => {
    const next = event.relatedTarget instanceof Node ? event.relatedTarget : null;
    if (row.contains(next) || row.matches(":hover") || hasOpenPopup(row)) return;
    unwatch(toolbar);
  };

  row.style.setProperty(TOOLBAR_WIDTH, FALLBACK_WIDTH);
  row.addEventListener("pointerenter", show);
  row.addEventListener("focusin", show);
  row.addEventListener("pointerleave", pointerLeft);
  row.addEventListener("focusout", focusLeft);

  return () => {
    row.removeEventListener("pointerenter", show);
    row.removeEventListener("focusin", show);
    row.removeEventListener("pointerleave", pointerLeft);
    row.removeEventListener("focusout", focusLeft);
    unwatch(toolbar);
    row.style.removeProperty(TOOLBAR_WIDTH);
  };
}

let cleanup: (() => void) | undefined;

onMounted(() => {
  if (el.value) cleanup = measureWidthOnShow(el.value);
});

onBeforeUnmount(() => {
  cleanup?.();
  cleanup = undefined;
});

const classes = computed(() => messageItem().toolbar({ className: props.class }));
</script>

<template>
  <div
    v-bind="attrs"
    ref="el"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-item-toolbar'"
    :class="classes"
  >
    <slot />
  </div>
</template>
