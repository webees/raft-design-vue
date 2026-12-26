<script setup lang="ts">
import { ContextMenuTrigger } from "reka-ui";

import { callHandlers } from "../../lib/call-handlers";
import { contextMenu } from "./context-menu.variants";
import { useContextMenuPoint } from "./context-menu-point";

defineOptions({ name: "RaftContextMenuTrigger", inheritAttrs: false });

withDefaults(defineProps<{ disabled?: boolean; as?: string; asChild?: boolean }>(), {
  disabled: false,
  as: undefined,
  asChild: false,
});

const attrs = useAttrs();
const triggerClass = computed(() =>
  contextMenu().trigger({ class: attrs.class as string | undefined }),
);
const point = useContextMenuPoint();

function record(event: MouseEvent | PointerEvent) {
  if (point) point.value = { x: event.clientX, y: event.clientY };
}

function onPointerDown(event: PointerEvent) {
  record(event);
  callHandlers(attrs.onPointerdown, event);
}

function onContextMenu(event: MouseEvent) {
  record(event);
  callHandlers(attrs.onContextmenu, event);
}
</script>

<template>
  <ContextMenuTrigger
    v-bind="{
      ...attrs,
      class: undefined,
      onPointerdown: undefined,
      onContextmenu: undefined,
    }"
    @pointerdown="onPointerDown"
    @contextmenu="onContextMenu"
    :disabled="disabled"
    :as="as"
    :as-child="asChild"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'context-menu-trigger'"
    :class="triggerClass"
  >
    <slot />
  </ContextMenuTrigger>
</template>
