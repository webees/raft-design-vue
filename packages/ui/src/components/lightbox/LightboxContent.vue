<script setup lang="ts">
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogTitle,
  VisuallyHidden,
} from "reka-ui";

import { toElement } from "../../lib/dom";
import { isElement, isHTMLElement, ownerWindow } from "../../lib/owner-window";
import { LightboxPortal } from "./LightboxPortal";
import { lightbox } from "./lightbox.recipe";
import { useLightboxModal, useLightboxOpen } from "./lightbox-context";
import { useStackedOnKind } from "../../lib/overlay-depth";
import { PopupSheetReset } from "../../lib/popup-boundary";

defineOptions({ name: "RaftLightboxContent", inheritAttrs: false });

const props = defineProps<{
  class?: string;
  finalFocus?: boolean | HTMLElement | null | (() => boolean | HTMLElement | null | undefined);
  initialFocus?: boolean | HTMLElement | null | (() => boolean | HTMLElement | null | undefined);
}>();

const emit = defineEmits<{
  closeAutoFocus: [event: Event];
  escapeKeyDown: [event: KeyboardEvent];
  focusOutside: [event: Event];
  interactOutside: [event: Event];
  openAutoFocus: [event: Event];
  pointerDownOutside: [event: Event];
}>();

const attrs = useAttrs();
const modal = useLightboxModal();
const open = useLightboxOpen();

const stackedOn = useStackedOnKind();
const nested = computed(() => stackedOn.value !== null);
const documentMode = computed(() => modal.value === "trap-focus");

const contentRef = ref<unknown>(null);
const classes = computed(() => lightbox({ nested: nested.value }).content({ class: props.class }));
const backdropClasses = computed(() => lightbox({ nested: nested.value }).backdrop());
const title = computed(() =>
  typeof attrs["aria-label"] === "string" ? attrs["aria-label"] : "Lightbox preview",
);

const LINE_STEP = 40;
const PAGE_FRACTION = 0.875;
const TABBABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "object",
  "embed",
  '[contenteditable]:not([contenteditable="false"])',
  "audio[controls]",
  "video[controls]",
  "summary",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function tabbableElements(popup: HTMLElement) {
  return Array.from(popup.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)).filter(
    (element) => element.tabIndex >= 0 && element.getClientRects().length > 0,
  );
}

function trapAltTab(event: KeyboardEvent, popup: HTMLElement) {
  if (event.key !== "Tab" || !event.altKey) return false;
  const elements = tabbableElements(popup);
  const target = isHTMLElement(event.target) ? event.target : null;
  const index = target ? elements.indexOf(target) : -1;
  if (index === -1) return false;
  const next = index + (event.shiftKey ? -1 : 1);
  if (next >= 0 && next < elements.length) return false;
  event.preventDefault();
  elements[(next + elements.length) % elements.length]?.focus();
  return true;
}

function takesKey(element: Element, key: string) {
  if (isHTMLElement(element) && element.isContentEditable) return true;
  if (element.closest("input, textarea, select")) return true;
  return key === " " && element.closest('button, summary, [role="button"]') !== null;
}

function inScroller(target: Element | null, popup: Element) {
  let node = target;
  while (node && node !== popup) {
    const element = node as HTMLElement;
    const style = ownerWindow(element).getComputedStyle(element);
    if (/(auto|scroll)/.test(style.overflowY) && element.scrollHeight > element.clientHeight)
      return true;
    if (/(auto|scroll)/.test(style.overflowX) && element.scrollWidth > element.clientWidth)
      return true;
    node = node.parentElement;
  }
  return false;
}

function onKeyDown(event: KeyboardEvent) {
  if (!documentMode.value) return;
  const popup = toElement(contentRef.value);
  const target = isElement(event.target) ? event.target : null;
  if (!popup || event.defaultPrevented || !target || !popup.contains(target)) return;
  if (trapAltTab(event, popup)) return;
  if (takesKey(target, event.key) || inScroller(target, popup)) return;

  const body = popup.querySelector<HTMLElement>('[data-slot="lightbox-body"]');
  const to = scrollKeyTarget(event, body ?? popup);
  if (!to) return;
  event.preventDefault();
  (body ?? popup).scrollTo(to);
}

function scrollKeyTarget(event: KeyboardEvent, scroller: HTMLElement) {
  const { altKey, ctrlKey, key, metaKey, shiftKey } = event;
  if (altKey) return null;
  const left = scroller.scrollLeft;
  const top = scroller.scrollTop;
  const page = scroller.clientHeight * PAGE_FRACTION;
  if (ctrlKey || metaKey) {
    if (key === "ArrowUp" || key === "Home") return { left, top: 0 };
    if (key === "ArrowDown" || key === "End") return { left, top: scroller.scrollHeight };
    return null;
  }
  switch (key) {
    case "ArrowUp":
      return { left, top: top - LINE_STEP };
    case "ArrowDown":
      return { left, top: top + LINE_STEP };
    case "ArrowLeft":
      return { left: left - LINE_STEP, top };
    case "ArrowRight":
      return { left: left + LINE_STEP, top };
    case "PageUp":
      return { left, top: top - page };
    case "PageDown":
      return { left, top: top + page };
    case " ":
      return { left, top: shiftKey ? top - page : top + page };
    case "Home":
      return { left, top: 0 };
    case "End":
      return { left, top: scroller.scrollHeight };
    default:
      return null;
  }
}

function onOpenAutoFocus(event: Event) {
  emit("openAutoFocus", event);
  if (event.defaultPrevented) return;
  const initial =
    typeof props.initialFocus === "function"
      ? props.initialFocus()
      : (props.initialFocus ?? !!documentMode.value);
  if (initial === false) {
    event.preventDefault();
    return;
  }
  if (isHTMLElement(initial)) {
    event.preventDefault();
    initial.focus();
    return;
  }
  const popup = toElement(contentRef.value);
  const view = popup ? ownerWindow(popup) : undefined;
  const raf = view?.requestAnimationFrame?.bind(view) ?? globalThis.requestAnimationFrame;
  raf?.(() => {
    const current = toElement(contentRef.value);
    const body = current?.querySelector<HTMLElement>('[data-slot="lightbox-body"]');
    if (!body) return;
    body.focus({ preventScroll: true });
  });
}

function onCloseAutoFocus(event: Event) {
  emit("closeAutoFocus", event);
  if (event.defaultPrevented) return;
  const final =
    typeof props.finalFocus === "function"
      ? props.finalFocus()
      : (props.finalFocus ?? documentMode.value);
  if (final === false) {
    event.preventDefault();
    return;
  }
  if (isHTMLElement(final)) {
    event.preventDefault();
    final.focus();
  }
}
</script>

<template>
  <LightboxPortal>
    <DialogOverlay
      v-if="modal === true"
      data-slot="lightbox-backdrop"
      :data-nested="nested ? '' : undefined"
      force-mount
      :class="backdropClasses"
    />
    <div
      v-else-if="open"
      data-slot="lightbox-backdrop"
      :data-nested="nested ? '' : undefined"
      :class="backdropClasses"
      style="pointer-events: auto"
    />
    <DialogContent
      ref="contentRef"
      data-slot="lightbox-content"
      v-bind="attrs"
      :class="classes"
      :trap-focus="modal !== false"
      :disable-outside-pointer-events="modal !== false"
      @keydown="onKeyDown"
      @open-auto-focus="onOpenAutoFocus"
      @close-auto-focus="onCloseAutoFocus"
      @escape-key-down="emit('escapeKeyDown', $event)"
      @pointer-down-outside="emit('pointerDownOutside', $event)"
      @focus-outside="emit('focusOutside', $event)"
      @interact-outside="emit('interactOutside', $event)"
    >
      <PopupSheetReset>
        <VisuallyHidden>
          <DialogTitle>{{ title }}</DialogTitle>
          <DialogDescription>
            Inspect the image or document. Use the arrow keys to scroll and Escape to close.
          </DialogDescription>
        </VisuallyHidden>
        <slot />
      </PopupSheetReset>
    </DialogContent>
  </LightboxPortal>
</template>
