<script setup lang="ts">
import { TooltipArrow } from "reka-ui";
import { tooltip } from "./tooltip.variants";

defineOptions({ name: "RaftTooltipArrow", inheritAttrs: false });

const attrs = useAttrs();
const arrowClass = computed(() => tooltip().arrow({ class: attrs.class as string | undefined }));
</script>

<template>
  <TooltipArrow
    :width="12"
    :height="6"
    data-slot="tooltip-arrow"
    v-bind="{ ...attrs, class: undefined }"
    :class="arrowClass"
  >
    <path d="M1 0H11L6 5.25Z" class="fill-layer-hud" />
  </TooltipArrow>
</template>
