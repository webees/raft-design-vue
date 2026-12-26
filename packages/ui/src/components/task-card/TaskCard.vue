<script setup lang="ts">
import { taskCard } from "./task-card.variants";

defineOptions({ name: "RaftTaskCard", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ busy?: boolean; disabled?: boolean; interactive?: boolean }>(),
  { busy: false, disabled: false },
);
const attrs = useAttrs();

const isInteractive = computed(() => props.interactive ?? attrs.onClick != null);
const rootClass = computed(() => taskCard().root({ className: attrs.class as string }));
const rootAttrs = computed(() => ({
  "data-slot": "task-card",
  "aria-busy": props.busy || undefined,
  "aria-disabled": props.disabled || undefined,
  "data-busy": props.busy ? "true" : undefined,
  "data-disabled": props.disabled ? "true" : undefined,
  "data-interactive": isInteractive.value ? "true" : undefined,
  ...attrs,
  class: rootClass.value,
}));
</script>

<template>
  <article v-bind="rootAttrs">
    <slot />
  </article>
</template>
