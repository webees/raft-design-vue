<script setup lang="ts">
import { useDrawerPart } from "./drawer-context";

defineOptions({ name: "RaftDrawerActions", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const { attrs, config, recipe: variants } = useDrawerPart();
const classes = computed(() => variants.value.actions({ class: props.class }));
</script>

<template>
  <div
    data-slot="drawer-actions"
    :data-stacked="config.swipeAxis === 'x' ? undefined : ''"
    v-bind="attrs"
    :class="classes"
  >
    <slot />
  </div>
</template>
