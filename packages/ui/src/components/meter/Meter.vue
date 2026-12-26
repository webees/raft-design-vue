<script setup lang="ts">
import { Primitive } from "reka-ui";
import { meter, type MeterSize } from "./meter.variants";
import { meterContextKey, type MeterContextValue } from "./meter-context";

defineOptions({ name: "RaftMeter", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    used: number;
    max?: number;
    warnAt?: number;
    valueText: string;
    size?: MeterSize;
    as?: string;
    asChild?: boolean;
  }>(),
  {
    max: 100,
    size: "md",
    as: "div",
    asChild: false,
  },
);

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isNaN(value) ? min : value));
}

const attrs = useAttrs();
const labelId = ref<string>();
const value = computed(() => clamp(props.used, 0, props.max));
const share = computed(() => (props.max > 0 ? value.value / props.max : 1));
const percentage = computed(() => {
  const raw = (value.value * 100) / props.max;
  return clamp(Number.isNaN(raw) ? 0 : raw, 0, 100);
});
const warnFrom = computed(() => (props.warnAt !== undefined ? clamp(props.warnAt, 0, 1) : 0.8));
const level = computed<MeterContextValue["level"]>(() => {
  if (share.value >= 1) return "full";
  if (share.value >= warnFrom.value) return "high";
  return "normal";
});
const registerLabelId = (id: string) => {
  labelId.value = id;
  return () => {
    if (labelId.value === id) labelId.value = undefined;
  };
};
const rootClass = computed(() =>
  meter({ size: props.size, warning: level.value !== "normal" }).root({
    className: attrs.class as string,
  }),
);

provide(
  meterContextKey,
  computed<MeterContextValue>(() => ({
    level: level.value,
    percentage: percentage.value,
    registerLabelId,
    size: props.size,
    valueText: props.valueText,
  })),
);

const visuallyHidden = {
  clipPath: "inset(50%)",
  overflow: "hidden",
  whiteSpace: "nowrap",
  border: 0,
  padding: 0,
  width: "1px",
  height: "1px",
  margin: "-1px",
  position: "fixed",
  top: 0,
  left: 0,
} as const;
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    data-slot="meter"
    :data-size="size"
    :data-level="level"
    role="meter"
    aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="value"
    :aria-valuetext="valueText"
    :aria-labelledby="labelId"
    v-bind="{ ...attrs, class: undefined }"
    :class="rootClass"
  >
    <slot />
    <span role="presentation" :style="visuallyHidden">x</span>
  </Primitive>
</template>
