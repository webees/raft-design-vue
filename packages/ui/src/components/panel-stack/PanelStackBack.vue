<script setup lang="ts">
import { ArrowLeft } from "lucide-vue-next";

import { cn } from "../../lib/cn";
import PanelAction from "../panel/PanelAction.vue";
import { usePanelStack } from "./panel-stack-context";

defineOptions({ name: "RaftPanelStackBack", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    className?: string;
    "aria-label"?: string;
  }>(),
  {},
);
const attrs = useAttrs();
const context = usePanelStack();
const bindings = computed(() => ({
  activateOnTouchEnd: true,
  ...attrs,
  "aria-label": props["aria-label"] ?? "Back",
  class: cn(props.className, attrs.class as string | undefined),
}));

const handleClick = (event: MouseEvent) => {
  if (event.defaultPrevented) return;
  context?.pop("back");
};
</script>

<template>
  <PanelAction v-bind="bindings" data-panel-stack-back="" @click="handleClick">
    <slot><ArrowLeft /></slot>
  </PanelAction>
</template>
