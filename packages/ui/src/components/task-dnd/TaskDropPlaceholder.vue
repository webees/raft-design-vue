<script setup lang="ts">
import type { CSSProperties } from "vue";

import { drag } from "../drag/drag.recipe";
import { useTaskDnd, useTaskDropState } from "./task-dnd-context";
import { taskDnd } from "./task-dnd.recipe";

defineOptions({ name: "RaftTaskDropPlaceholder", inheritAttrs: false });

const props = defineProps<{
  class?: string;
  id: string | number;
  placement?: "before" | "after";
  style?: string | CSSProperties;
}>();

const attrs = useAttrs();
const context = useTaskDnd();

const dropState = useTaskDropState(() => props.id, {
  placement: () => props.placement,
  excludeOwn: true,
});

const classes = computed(() =>
  drag().placeholder({
    class: taskDnd().placeholder({ class: props.class }),
  }),
);
const placeholderStyle = computed(() => [
  props.style,
  context?.activeHeight() == null
    ? {}
    : { "--task-dnd-placeholder-height": `${context.activeHeight()}px` },
]);
const slotName = computed(
  () => (attrs["data-slot"] as string | undefined) ?? "task-drop-placeholder",
);
const rootAttrs = computed(() => ({
  "aria-hidden": "true" as const,
  "data-drop-state": dropState.value,
  "data-slot": slotName.value,
  ...attrs,
}));
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="classes"
    :style="placeholderStyle"
  />
</template>
