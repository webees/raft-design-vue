<script setup lang="ts">
import { PopoverTrigger } from "reka-ui";
import { popover } from "./popover.variants";
import { omitAttrs } from "../../lib/attrs";

defineOptions({ name: "RaftPopoverTrigger", inheritAttrs: false });

withDefaults(
  defineProps<{
    asChild?: boolean;
  }>(),
  {
    asChild: false,
  },
);

const attrs = useAttrs();
const triggerClass = computed(() =>
  popover().trigger({ class: attrs.class as string | undefined }),
);
const triggerAttrs = computed(() => omitAttrs(attrs, "class"));
</script>

<template>
  <PopoverTrigger
    :as-child="asChild"
    data-slot="popover-trigger"
    v-bind="triggerAttrs"
    :class="triggerClass"
  >
    <slot />
  </PopoverTrigger>
</template>
