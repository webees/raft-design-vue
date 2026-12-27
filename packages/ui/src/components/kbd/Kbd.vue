<script setup lang="ts">
import { kbd, type KbdSize } from "./kbd.recipe";

defineOptions({ name: "RaftKbd", inheritAttrs: false });
const props = withDefaults(defineProps<{ size?: KbdSize }>(), { size: "sm" });
const attrs = useAttrs();

const rootClass = computed(() =>
  kbd({ size: props.size }).root({ className: attrs.class as string | undefined }),
);
</script>

<template>
  <kbd
    v-bind="{ 'data-slot': 'kbd', ...attrs, class: undefined }"
    :class="rootClass"
  >
    <slot />
  </kbd>
</template>
