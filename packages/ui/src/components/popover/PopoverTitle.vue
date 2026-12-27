<script setup lang="ts">
import { Primitive } from "reka-ui";

import { usePopoverPart } from "./popover-context";

defineOptions({ name: "RaftPopoverTitle", inheritAttrs: false });

const attrs = useAttrs();
const classes = usePopoverPart("title");
</script>

<template>
  <Primitive
    as="div"
    data-slot="popover-title"
    v-bind="{ ...attrs, class: undefined }"
    :class="classes"
  >
    <slot />
  </Primitive>
</template>
