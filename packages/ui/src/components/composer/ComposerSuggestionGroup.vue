<script setup lang="ts">
import { composerSuggestionList } from "./composer-suggestion.recipe";

defineOptions({ name: "RaftComposerSuggestionGroup", inheritAttrs: false });

const props = withDefaults(defineProps<{ class?: string; separated?: boolean }>(), {
  separated: false,
});

const attrs = useAttrs();
const classes = computed(() =>
  composerSuggestionList({ separated: props.separated }).group({
    class: props.class,
  }),
);
</script>

<template>
  <div data-slot="composer-suggestion-group" v-bind="attrs" :class="classes">
    <slot />
  </div>
</template>
