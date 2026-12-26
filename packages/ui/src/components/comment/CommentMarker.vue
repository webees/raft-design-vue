<script setup lang="ts">
import { Primitive } from "reka-ui";

import { comment } from "./comment.recipe";

defineOptions({ name: "RaftCommentMarker", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    active?: boolean;
    as?: string;
    class?: string;
  }>(),
  { active: false, as: "button" },
);

const attrs = useAttrs();
const classes = computed(() => comment().marker({ class: props.class }));
const dataSlot = computed(() => (attrs["data-slot"] as string | undefined) ?? "comment-marker");
const buttonType = computed<"button" | "submit" | "reset" | undefined>(
  () =>
    (attrs.type as "button" | "submit" | "reset" | undefined) ??
    (props.as === "button" ? "button" : undefined),
);
</script>

<template>
  <Primitive
    :as="props.as"
    v-bind="attrs"
    :class="classes"
    :data-active="props.active ? '' : undefined"
    :data-slot="dataSlot"
    :type="buttonType"
  >
    <slot />
  </Primitive>
</template>
