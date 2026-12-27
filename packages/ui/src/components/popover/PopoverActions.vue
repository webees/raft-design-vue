<script setup lang="ts">
import { usePopoverPart } from "./popover-context";

defineOptions({ name: "RaftPopoverActions", inheritAttrs: false });

const attrs = useAttrs();
const classes = usePopoverPart("actions", "shrink-0");
</script>

<template>
  <div data-slot="popover-actions" v-bind="{ ...attrs, class: undefined }" :class="classes">
    <slot />
  </div>
</template>
