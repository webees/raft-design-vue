<script setup lang="ts">
import { cn } from "../../lib/cn";
import type { StepStatus } from ".";

defineOptions({ name: "RaftOtterIndicator", inheritAttrs: false });

const props = defineProps<{
  status: StepStatus;
  class?: string;
}>();
const attrs = useAttrs();

const rootClass = computed(() =>
  cn("r-otter-indicator", `r-otter-indicator--${props.status}`, props.class),
);
</script>

<template>
  <svg
    v-bind="{ ...attrs, class: undefined }"
    viewBox="0 0 48 48"
    aria-hidden="true"
    width="100%"
    height="100%"
    data-slot="otter-indicator"
    :class="rootClass"
  >
    <circle class="r-otter-indicator__track" cx="24" cy="24" r="17" />
    <path
      v-if="status === 'finish'"
      class="r-otter-indicator__mark r-otter-indicator__mark--finish"
      d="m15 24 6 6 12-13"
    />
    <path
      v-else-if="status === 'error'"
      class="r-otter-indicator__mark r-otter-indicator__mark--error"
      d="M17 17 31 31M31 17 17 31"
    />
    <circle
      v-else
      class="r-otter-indicator__mark"
      :class="
        status === 'process'
          ? 'r-otter-indicator__mark--process'
          : 'r-otter-indicator__mark--wait'
      "
      cx="24"
      cy="24"
      :r="status === 'process' ? 7 : 4"
    />
  </svg>
</template>
