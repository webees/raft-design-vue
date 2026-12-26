<script setup lang="ts">
import { composerDropOverlay } from "./composer-drop-overlay.recipe";

defineOptions({ name: "RaftComposerDropOverlay", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const classes = computed(() =>
  composerDropOverlay().dropOverlay({
    class: props.class,
  }),
);
</script>

<template>
  <div data-slot="composer-drop-overlay" v-bind="attrs" :class="classes">
    <slot />
  </div>
</template>
