<script setup lang="ts">
import { PopoverTrigger } from "reka-ui";

import { mobileNavServer } from "./mobile-nav-server.recipe";
import { useMobileNavServer } from "./mobile-nav-server-context";
import { TOUCH_DRAG_HOLD_MS, TOUCH_DRAG_TOLERANCE_PX } from "../../lib/drag-constants";
import { callHandlers } from "../../lib/call-handlers";
import { toElement } from "../../lib/dom";

defineOptions({ name: "RaftMobileNavServerItem", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    class?: string;
  }>(),
  { disabled: false },
);

const attrs = useAttrs();
const context = useMobileNavServer();
const generatedId = useId();
const triggerId = computed(() => (attrs.id as string | undefined) ?? generatedId);
const classes = computed(() => mobileNavServer().item({ class: props.class }));
const holdTimer = ref<ReturnType<typeof setTimeout> | null>(null);
const holdStart = ref<{ x: number; y: number } | null>(null);
const held = ref(false);
const triggerEl = ref<HTMLElement | null>(null);
const setTrigger = (value: unknown) => {
  triggerEl.value = toElement(value);
  context.triggerRef.value = triggerEl.value;
};

function startHold(event: PointerEvent) {
  if (props.disabled) return;
  clearHold();
  held.value = false;
  context.openType.value =
    event.pointerType === "touch" || event.pointerType === "pen" ? "touch" : "mouse";
  if (event.button !== 0) return;
  holdStart.value = { x: event.clientX, y: event.clientY };
  holdTimer.value = setTimeout(() => {
    holdTimer.value = null;
    held.value = true;
    if (!context.open.value) context.setOpen(true);
  }, TOUCH_DRAG_HOLD_MS);
}

function moveHold(event: PointerEvent) {
  const start = holdStart.value;
  if (!start) return;
  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > TOUCH_DRAG_TOLERANCE_PX) {
    clearHold();
  }
}

function clearHold() {
  if (holdTimer.value !== null) clearTimeout(holdTimer.value);
  holdTimer.value = null;
  holdStart.value = null;
}

function handleClick(event: MouseEvent) {
  if (!held.value) return;
  held.value = false;
  event.preventDefault();
  callHandlers(attrs.onClick, event);
  event.stopImmediatePropagation();
}

function handleContextMenu(event: MouseEvent) {
  event.preventDefault();
}

function noteKeyboardOpen(event: KeyboardEvent) {
  if (props.disabled) return;
  if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
    context.openType.value = "keyboard";
  }
}

onBeforeUnmount(() => {
  clearHold();
  if (context.triggerRef.value === triggerEl.value) context.triggerRef.value = null;
});
</script>

<template>
  <PopoverTrigger
    :id="triggerId"
    :ref="setTrigger"
    v-bind="{ ...attrs, class: undefined, type: undefined }"
    :type="(attrs.type as string | undefined) ?? 'button'"
    :class="classes"
    :disabled="disabled"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'mobile-nav-server-item'"
    @pointerdown="startHold"
    @pointermove="moveHold"
    @pointerup="clearHold"
    @pointercancel="clearHold"
    @pointerleave="clearHold"
    @keydown="noteKeyboardOpen"
    @click.capture="handleClick"
    @contextmenu="handleContextMenu"
  >
    <slot />
  </PopoverTrigger>
</template>
