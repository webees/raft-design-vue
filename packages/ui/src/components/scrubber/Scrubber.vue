<script setup lang="ts">
import { SliderRoot } from "reka-ui";

import { clampTime, provideScrubber } from "./scrubber-context";
import { scrubber } from "./scrubber.recipe";

defineOptions({ name: "RaftScrubber", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    value: number;
    max: number;
    onValueChange?: (value: number) => void;
    onValueCommitted?: (value: number) => void;
    keyStep?: number;
    largeKeyStep?: number;
    disabled?: boolean;
  }>(),
  { keyStep: 5, largeKeyStep: 10, disabled: false },
);
const attrs = useAttrs();

const length = computed(() => (Number.isFinite(props.max) && props.max > 0 ? props.max : 0));
const current = computed(() =>
  clampTime(Number.isFinite(props.value) ? props.value : 0, length.value),
);
const disabled = computed(() => props.disabled || length.value === 0);
provideScrubber({
  max: length,
  value: current,
  disabled,
  keyStep: computed(() => props.keyStep),
  largeKeyStep: computed(() => props.largeKeyStep),
  seek: (next) => {
    const time = clampTime(next, length.value);
    props.onValueChange?.(time);
    props.onValueCommitted?.(time);
  },
});

const rootClass = computed(() => scrubber().root({ className: attrs.class as string }));
const rootAttrs = computed(() => {
  const {
    class: _class,
    "onUpdate:modelValue": _update,
    "onUpdate:modelvalue": _updateLower,
    onValueCommit: _commit,
    min: _min,
    max: _max,
    step: _step,
    value: _value,
    modelValue: _modelValue,
    defaultValue: _defaultValueCamel,
    "default-value": _defaultValue,
    ...rest
  } = attrs;
  return rest;
});
const onModel = (values: number[] | undefined) => {
  const next = values?.[0];
  if (next !== undefined) props.onValueChange?.(clampTime(next, length.value));
};
const onCommit = (values: number[]) => {
  const next = values?.[0];
  if (next !== undefined) props.onValueCommitted?.(clampTime(next, length.value));
};
</script>

<template>
  <SliderRoot
    data-slot="scrubber"
    :model-value="[current]"
    :min="0"
    :max="length || 1"
    :step="0.001"
    :disabled="disabled"
    :class="rootClass"
    @update:model-value="onModel"
    @value-commit="onCommit"
    v-bind="rootAttrs"
  >
    <slot />
  </SliderRoot>
</template>
