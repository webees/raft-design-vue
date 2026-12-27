<script setup lang="ts">
import { mergeProps } from "vue";
import { searchTrigger } from "./search-trigger.recipe";

defineOptions({ name: "RaftSearchTrigger", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    as?: string;
    type?: "button" | "submit" | "reset";
    class?: string;
  }>(),
  { as: "button", type: "button" },
);

const attrs = useAttrs();
const classes = computed(() => searchTrigger().root({ class: props.class }));
const rootAttrs = computed(() =>
  mergeProps(
    {
      type: props.as === "button" ? props.type : void 0,
      "data-slot": "search-trigger",
    },
    attrs,
    { class: classes.value },
  ),
);
</script>

<template>
  <component :is="as" v-bind="rootAttrs">
    <slot />
  </component>
</template>
