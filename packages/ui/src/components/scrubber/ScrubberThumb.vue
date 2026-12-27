<script setup lang="ts">
import { SliderThumb } from "reka-ui";

import { callHandlers } from "../../lib/call-handlers";
import { formatTimecode } from "../timecode/format-timecode";
import { useScrubberContext } from "./scrubber-context";
import { scrubber } from "./scrubber.recipe";

defineOptions({ name: "RaftScrubberThumb", inheritAttrs: false });

const props = defineProps<{
  getAriaValueText?: (formatted: string, value: number) => string;
}>();
const attrs = useAttrs();
const context = useScrubberContext("ScrubberThumb");
const thumbClass = computed(() => scrubber().thumb({ className: attrs.class as string }));
const formatted = computed(() => formatTimecode(context.value.value));
const valueText = computed(() =>
  props.getAriaValueText
    ? props.getAriaValueText(formatted.value, context.value.value)
    : formatted.value,
);
const thumbAttrs = computed(() => {
  const { class: _class, onKeydown: _onKeydown, ...rest } = attrs;
  return rest;
});

const KEY_DIRECTION: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  PageUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageDown: -1,
};
const handleKeydown = (event: KeyboardEvent) => {
  callHandlers(attrs.onKeydown, event);
  const direction = KEY_DIRECTION[event.key];
  if (event.defaultPrevented) {
    event.stopPropagation();
    return;
  }
  if (direction === undefined) return;
  event.preventDefault();
  event.stopPropagation();
  const large = event.shiftKey || event.key === "PageUp" || event.key === "PageDown";
  context.seek(
    context.value.value + direction * (large ? context.largeKeyStep.value : context.keyStep.value),
  );
};
</script>

<template>
  <SliderThumb
    data-slot="scrubber-thumb"
    :aria-valuetext="valueText"
    :class="thumbClass"
    @keydown="handleKeydown"
    v-bind="thumbAttrs"
  />
</template>
