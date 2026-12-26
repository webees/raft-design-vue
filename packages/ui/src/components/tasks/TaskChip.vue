<script setup lang="ts">
import { cn } from "../../lib/cn";
import type { TaskStatusId } from "../../lib/task-status";
import { taskChip, type TaskChipSize, type TaskChipVariant } from "./task-chip.variants";

defineOptions({ name: "RaftTaskChip", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    status: TaskStatusId;
    loading?: boolean;
    variant?: TaskChipVariant;
    size?: TaskChipSize;
  }>(),
  { loading: false, variant: "default", size: "default" },
);
const attrs = useAttrs();
const rootClass = computed(() =>
  cn(
    taskChip({ status: props.status, variant: props.variant, size: props.size }).root({
      class: attrs.class as string,
    }),
    props.loading && "pointer-events-none opacity-dimmed",
  ),
);
const slotName = computed(() => (attrs["data-slot"] as string | undefined) ?? "task-chip");
const statusName = computed(() => (attrs["data-status"] as string | undefined) ?? props.status);
const inlineReference = computed(
  () => (attrs["data-inline-reference"] as string | undefined) ?? "",
);
const loadingName = computed(
  () => (attrs["data-loading"] as string | undefined) ?? (props.loading ? "true" : undefined),
);
</script>

<template>
  <span
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="slotName"
    :data-inline-reference="inlineReference"
    :data-loading="loadingName"
    :data-status="statusName"
    :class="rootClass"
  >
    <slot />
  </span>
</template>
