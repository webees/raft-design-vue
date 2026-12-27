<script setup lang="ts">
import { composer } from "./composer.recipe";

defineOptions({ name: "RaftComposer", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const classes = computed(() => composer().root({ class: props.class }));
</script>

<template>
  <div data-slot="composer" v-bind="attrs" :class="classes">
    <slot />
  </div>
</template>
