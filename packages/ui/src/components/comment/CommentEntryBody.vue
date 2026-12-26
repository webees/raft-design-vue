<script setup lang="ts">
import { comment } from "./comment.recipe";

defineOptions({ name: "RaftCommentEntryBody", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    as?: string;
    clamp?: boolean;
    class?: string;
  }>(),
  { as: "div", clamp: false },
);

const attrs = useAttrs();
const classes = computed(() =>
  comment({ clamp: props.clamp }).entryBody({
    class: props.class,
  }),
);
</script>

<template>
  <component
    :is="props.as"
    v-bind="attrs"
    :class="classes"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'comment-entry-body'"
    :data-clamp="props.clamp ? '' : undefined"
  >
    <slot />
  </component>
</template>
