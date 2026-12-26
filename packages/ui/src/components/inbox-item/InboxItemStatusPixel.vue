<script setup lang="ts">
import { omitAttrs } from "../../lib/attrs";
import type { TaskStatusId } from "../../lib/task-status";
import TaskStatusIcon from "../tasks/TaskStatusIcon.vue";
import { InboxItemHoverTarget } from "./inbox-item-parts";
import { inboxItemRecipe } from "./inbox-item.recipe";
import { useInboxItemStatusRoom } from "./inbox-item-status-room";

defineOptions({ name: "RaftInboxItemStatusPixel", inheritAttrs: false });

const props = defineProps<{
  status: TaskStatusId;
  "aria-label": string;
}>();

const attrs = useAttrs();
const pixel = ref<{ $el?: HTMLElement } | null>(null);
const rootClass = computed(() =>
  inboxItemRecipe().itemStatusPixel({
    class: attrs.class as string | undefined,
  }),
);
const rootAttrs = computed(() => ({
  role: "img",
  "data-slot": "inbox-item-status-pixel",
  ...omitAttrs(attrs, "class"),
}));
useInboxItemStatusRoom(() => pixel.value?.$el ?? null);
</script>

<template>
  <InboxItemHoverTarget
    ref="pixel"
    v-bind="rootAttrs"
    :aria-label="props['aria-label']"
    :class="rootClass"
  >
    <slot>
      <TaskStatusIcon :status="status" />
    </slot>
  </InboxItemHoverTarget>
</template>
