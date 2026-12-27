<script setup lang="ts">
import type { StyleValue } from "vue";

import { toast as toastStyles } from "./toast.recipe";

defineOptions({ name: "RaftToastProgress", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    duration?: number;
    class?: string;
  }>(),
  {
    duration: 5000,
  },
);

const attrs = useAttrs();
const classes = computed(() => toastStyles().progress({ class: props.class }));
const progressStyle = computed<StyleValue>(() => [
  attrs.style as StyleValue,
  { "--toast-progress-duration": `${props.duration}ms` },
]);
</script>

<template>
  <div
    v-bind="{ ...attrs, style: undefined }"
    :aria-hidden="(attrs['aria-hidden'] as boolean | 'true' | 'false' | undefined) ?? 'true'"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'toast-progress'"
    :style="progressStyle"
    :class="classes"
  />
</template>
