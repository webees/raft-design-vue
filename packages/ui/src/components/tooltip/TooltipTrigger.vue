<script setup lang="ts">
import { computed, onScopeDispose, shallowRef, useId, useSlots, watch } from "vue";
import { TooltipTrigger } from "reka-ui";

import { omitAttrs } from "../../lib/attrs";
import { toElement } from "../../lib/dom";
import { provideInsideTooltipTrigger, useTooltipRootControls } from "./tooltip-context";
import { useTooltipTouch } from "./tooltip-touch";
import { tooltip } from "./tooltip.variants";

defineOptions({ name: "RaftTooltipTrigger", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    asChild?: boolean;
    disabled?: boolean;
    id?: string;
    openOnLongPress?: boolean | "auto";
    openOnTap?: boolean;
    closeOnClick?: boolean;
  }>(),
  {
    asChild: false,
    disabled: false,
    openOnTap: false,
    closeOnClick: undefined,
  },
);

const attrs = useAttrs();
const slots = useSlots();
const root = useTooltipRootControls();
const generatedId = `raft-tooltip-trigger-${useId()}`;
const touchEnabled = computed(() => !!root && !root.isDisabled() && !props.disabled);
const longPress = computed(() => (touchEnabled.value ? (props.openOnLongPress ?? "auto") : false));
const tap = computed(() => touchEnabled.value && props.openOnTap);
const closeOnClick = computed(() => props.closeOnClick ?? !props.openOnTap);
const dataSlot = computed(() => {
  if (typeof attrs["data-slot"] === "string") return attrs["data-slot"];
  if (props.asChild) {
    const child = slots.default?.()[0];
    const childSlot = (child?.props as Record<string, unknown> | null)?.["data-slot"];
    if (typeof childSlot === "string") return childSlot;
  }
  return "tooltip-trigger";
});
const triggerClass = computed(() =>
  tooltip({ longPress: longPress.value !== false }).trigger({
    class: attrs.class as string | undefined,
  }),
);
const triggerAttrs = computed(() => {
  const rest = omitAttrs(attrs, "class", "data-slot", "data-tooltip-long-press");
  rest["data-tooltip-long-press"] =
    attrs["data-tooltip-long-press"] ?? (longPress.value === true ? "" : undefined);
  return rest;
});

provideInsideTooltipTrigger();

const touch = useTooltipTouch({
  get longPress() {
    return longPress.value;
  },
  get tap() {
    return tap.value;
  },
  isOpen: () => root?.isOpen() ?? false,
  open: () => root?.open(),
  close: () => root?.close(),
});

watch(
  closeOnClick,
  (close) => {
    if (!root) return;
    const disabled = !close;
    if (disabled) root.setNoClickClose(true);
    return () => {
      if (disabled) root.setNoClickClose(false);
    };
  },
  { immediate: true },
);

const element = shallowRef<HTMLElement | null>(null);
let disconnectElement = () => {};

function setElement(value: unknown) {
  element.value = toElement(value);
}

watch(
  element,
  (node) => {
    disconnectElement();
    disconnectElement = () => {};
    if (!node) return;
    const unregister = root?.registerTrigger(node);
    const pointerDown = (event: Event) => {
      const pointer = event as PointerEvent;
      if (pointer.pointerType === "touch") root?.permitClose();
      touch.onPointerDownCapture(pointer);
    };
    const click = (event: Event) => {
      const mouse = event as MouseEvent;
      root?.permitClose();
      touch.onClickCapture(mouse);
    };
    const listeners: [string, EventListener, boolean][] = [
      ["pointerdown", pointerDown, true],
      ["pointermove", (event) => touch.onPointerMove(event as PointerEvent), false],
      ["pointerup", (event) => touch.onPointerUp(event as PointerEvent), false],
      ["pointercancel", (event) => touch.onPointerCancel(event as PointerEvent), false],
      ["touchstart", (event) => touch.onTouchStart(event as TouchEvent), false],
      ["touchend", (event) => touch.onTouchEnd(event as TouchEvent), false],
      ["contextmenu", (event) => touch.onContextMenu(event as MouseEvent), false],
      ["click", click, true],
    ];
    for (const [type, listener, capture] of listeners)
      node.addEventListener(type, listener, capture);
    disconnectElement = () => {
      for (const [type, listener, capture] of listeners) {
        node.removeEventListener(type, listener, capture);
      }
      unregister?.();
    };
  },
  { flush: "post" },
);

onScopeDispose(() => disconnectElement());
</script>

<template>
  <TooltipTrigger
    :ref="setElement"
    v-bind="triggerAttrs"
    :as-child="asChild"
    :disabled="disabled || undefined"
    :id="id ?? generatedId"
    :data-slot="dataSlot"
    :class="triggerClass"
  >
    <slot />
  </TooltipTrigger>
</template>
