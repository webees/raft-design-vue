<script setup lang="ts">
import type { TaskStatusId } from "../../lib/task-status";
import TaskStatusBadge from "../tasks/TaskStatusBadge.vue";
import { inboxItemRecipe } from "./inbox-item.recipe";

defineOptions({ name: "RaftInboxItemStatusWord", inheritAttrs: false });

withDefaults(
  defineProps<{
    status: TaskStatusId;
    loading?: boolean;
  }>(),
  { loading: false },
);

const attrs = useAttrs();
const rootClass = computed(() =>
  inboxItemRecipe().itemStatusWord({
    class: attrs.class as string | undefined,
  }),
);
</script>

<template>
  <TaskStatusBadge
    v-bind="{ ...attrs, class: undefined }"
    data-inbox-item-status-word
    :status="status"
    :loading="loading"
    size="sm"
    :class="rootClass"
  >
    <slot />
  </TaskStatusBadge>
</template>
