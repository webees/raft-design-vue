<script setup lang="ts">
import Button from "../button/Button.vue";
import { useVideoControlsPlacement } from "./video-controls-context";
import { videoControls as videoControlsRecipe } from "./video-controls.recipe";

defineOptions({ name: "RaftVideoControlsButton", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    size?: "icon" | "text";
    onMousedown?: (event: MouseEvent) => void;
  }>(),
  { size: "icon" },
);
const attrs = useAttrs();
const placement = useVideoControlsPlacement();
const buttonClass = computed(() =>
  videoControlsRecipe({ placement: placement(), size: props.size }).button({
    className: attrs.class as string,
  }),
);
const handleMousedown = (event: MouseEvent) => {
  props.onMousedown?.(event);
  if (!event.defaultPrevented) event.preventDefault();
};
</script>

<template>
  <Button
    type="button"
    variant="ghost"
    :size="size === 'icon' ? 'icon-md' : 'md'"
    :class="buttonClass"
    @mousedown="handleMousedown"
    v-bind="{ ...attrs, class: undefined }"
  >
    <slot />
  </Button>
</template>
