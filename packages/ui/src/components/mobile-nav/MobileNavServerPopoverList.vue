<script setup lang="ts">
import ScrollArea from "../scroll-area/ScrollArea.vue";
import { scrollToElement } from "../scroll-area/scroll-to-element";
import { mobileNavServer } from "./mobile-nav-server.recipe";
import { toElement } from "../../lib/dom";
import { ownerWindow } from "../../lib/owner-window";

defineOptions({ name: "RaftMobileNavServerPopoverList", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    openOnCurrent?: boolean;
    class?: string;
  }>(),
  { openOnCurrent: true },
);

const attrs = useAttrs();
let stop: (() => void) | undefined;
let areaElement: HTMLElement | null = null;
let pinnedArea: HTMLElement | null = null;

function pinCurrentRow(list: HTMLElement) {
  const view = ownerWindow(list);
  let active = true;
  const show = () => {
    if (!active) return;
    const current = list.querySelector('[aria-current="true"]');
    if (!current) return;
    const offset = parseFloat(view.getComputedStyle(list).paddingBottom) || 0;
    scrollToElement(list, current as HTMLElement, "vertical", { block: "nearest", offset });
  };
  const release = () => {
    active = false;
  };
  const events = ["pointerdown", "touchstart", "wheel", "keydown"] as const;
  for (const type of events) list.addEventListener(type, release, { passive: true });
  const resize = typeof view.ResizeObserver === "undefined" ? null : new view.ResizeObserver(show);
  resize?.observe(list);
  show();
  return () => {
    resize?.disconnect();
    for (const type of events) list.removeEventListener(type, release);
  };
}

function syncPin() {
  if (!props.openOnCurrent || !areaElement) {
    stop?.();
    stop = undefined;
    pinnedArea = null;
    return;
  }
  if (pinnedArea === areaElement && stop) return;
  stop?.();
  stop = undefined;
  pinnedArea = areaElement;
  stop = pinCurrentRow(areaElement);
}

const setArea = (value: unknown) => {
  areaElement = toElement(value);
  syncPin();
};

watch(() => props.openOnCurrent, syncPin, { flush: "post" });

onBeforeUnmount(() => {
  stop?.();
  stop = undefined;
  areaElement = null;
  pinnedArea = null;
});
</script>

<template>
  <ScrollArea
    :ref="setArea"
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'mobile-nav-server-popover-list'"
    overscroll="contain"
    :tabindex="-1"
    :class="mobileNavServer().list({ class: props.class })"
  >
    <slot />
  </ScrollArea>
</template>
