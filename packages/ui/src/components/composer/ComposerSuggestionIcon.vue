<script setup lang="ts">
import { composerSuggestionList } from "./composer-suggestion.recipe";

defineOptions({ name: "RaftComposerSuggestionIcon", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    class?: string;
    variant?: "avatar" | "framed" | "auxiliary" | "inline";
  }>(),
  { variant: "avatar" },
);

const attrs = useAttrs();
const classes = computed(() =>
  composerSuggestionList({ iconVariant: props.variant }).icon({
    class: props.class,
  }),
);
</script>

<template>
  <span data-slot="composer-suggestion-icon" v-bind="attrs" :class="classes">
    <slot />
  </span>
</template>
