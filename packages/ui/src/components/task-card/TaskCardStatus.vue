<script setup lang="ts">
import { cn } from "../../lib/cn";
import type { TaskStatusId } from "../../lib/task-status";
import { taskStatusSoft } from "../tasks/task-status.variants";
import TaskStatusIcon from "../tasks/TaskStatusIcon.vue";
import { taskCardStatus } from "./task-card.variants";

defineOptions({ name: "RaftTaskCardStatus", inheritAttrs: false });

const props = withDefaults(defineProps<{ status: TaskStatusId; busy?: boolean }>(), {
  busy: false,
});
const attrs = useAttrs();

const rootClass = computed(() =>
  cn(taskCardStatus(), taskStatusSoft({ status: props.status }), attrs.class as string),
);
const rootAttrs = computed(() => ({
  type: "button" as const,
  "data-slot": "task-card-status",
  "data-busy": props.busy ? "true" : undefined,
  "aria-busy": props.busy || undefined,
  ...attrs,
  class: rootClass.value,
}));
</script>

<template>
  <button v-bind="rootAttrs">
    <slot>
      <TaskStatusIcon :status="status" />
    </slot>
  </button>
</template>
