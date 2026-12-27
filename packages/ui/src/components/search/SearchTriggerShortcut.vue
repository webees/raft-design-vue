<script setup lang="ts">
import { mergeProps } from "vue";
import Kbd from "../kbd/Kbd.vue";
import { searchTrigger } from "./search-trigger.recipe";

defineOptions({ name: "RaftSearchTriggerShortcut", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const classes = computed(() => searchTrigger().shortcut({ class: props.class }));
const rootAttrs = computed(() =>
  mergeProps({ "data-slot": "search-trigger-shortcut" }, attrs, { class: classes.value }),
);
</script>

<template>
  <Kbd v-bind="rootAttrs">
    <slot />
  </Kbd>
</template>
