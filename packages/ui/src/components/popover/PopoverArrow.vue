<script setup lang="ts">
import { PopoverArrow, useDirection } from "reka-ui";
import { popover } from "./popover.variants";

defineOptions({ name: "RaftPopoverArrow", inheritAttrs: false });

const attrs = useAttrs();
const arrowClass = computed(() => popover().arrow({ class: attrs.class as string | undefined }));
const direction = useDirection();
</script>

<template>
  <PopoverArrow as-child>
    <div
      :data-dir="direction"
      :width="8"
      :height="8"
      data-slot="popover-arrow"
      v-bind="{ ...attrs, class: undefined }"
      :class="arrowClass"
    >
      <slot />
    </div>
  </PopoverArrow>
</template>
