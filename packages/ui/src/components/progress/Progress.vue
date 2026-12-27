<script setup lang="ts">
import { Primitive } from "reka-ui";

import { progress, type ProgressSize, type ProgressVariant } from "./progress.recipe";
import { progressStateAttributes, provideProgress, type ProgressStatus } from "./progress-context";
import ProgressIndicator from "./ProgressIndicator.vue";
import { ProgressHeader, ProgressLabel, ProgressTrack, ProgressValue } from "./parts";

defineOptions({ name: "RaftProgress", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue?: number | null;
    min?: number;
    max?: number;
    format?: Intl.NumberFormatOptions;
    locale?: Intl.LocalesArgument;
    getAriaValueText?: (formattedValue: string, value: number | null) => string;
    variant?: ProgressVariant;
    size?: ProgressSize;
    as?: string;
    asChild?: boolean;
  }>(),
  {
    modelValue: 0,
    min: 0,
    max: 100,
    variant: "primary",
    size: "md",
    as: "div",
    asChild: false,
  },
);
const attrs = useAttrs();

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

const indeterminate = computed(
  () => props.modelValue == null || !Number.isFinite(props.modelValue),
);
const percentage = computed(() => {
  if (indeterminate.value) return null;
  const raw = (((props.modelValue as number) - props.min) * 100) / (props.max - props.min);
  return clamp(Number.isNaN(raw) ? 0 : raw, 0, 100);
});
const clampedValue = computed(() =>
  indeterminate.value ? null : clamp(props.modelValue as number, props.min, props.max),
);
const status = computed<ProgressStatus>(() => {
  if (clampedValue.value == null) return "indeterminate";
  return clampedValue.value === props.max ? "complete" : "progressing";
});
const formattedValue = computed(() => {
  if (clampedValue.value == null || percentage.value == null) return "";
  return props.format
    ? new Intl.NumberFormat(props.locale, props.format).format(clampedValue.value)
    : new Intl.NumberFormat(props.locale, { style: "percent" }).format(percentage.value / 100);
});
const labelId = ref<string | undefined>(undefined);
const registerLabel = (id: string) => {
  labelId.value = id;
  return () => {
    if (labelId.value === id) labelId.value = undefined;
  };
};

const ariaLabelledBy = computed(
  () => (attrs["aria-labelledby"] as string | undefined) ?? (labelId.value || undefined),
);
const ariaValueText = computed(() => {
  const explicit = attrs["aria-valuetext"] as string | undefined;
  if (explicit !== undefined) return explicit;
  if (props.getAriaValueText) {
    return props.getAriaValueText(formattedValue.value, props.modelValue ?? null);
  }
  return formattedValue.value || "indeterminate progress";
});
const rootClass = computed(() =>
  progress({ size: props.size, variant: props.variant }).root({ className: attrs.class as string }),
);

provideProgress({
  status,
  percentage,
  formattedValue,
  value: computed(() => props.modelValue ?? null),
  registerLabel,
});

const visuallyHidden = {
  clipPath: "inset(50%)",
  overflow: "hidden",
  whiteSpace: "nowrap",
  border: 0,
  padding: 0,
  width: "1px",
  height: "1px",
  margin: 0,
  position: "fixed",
  top: 0,
  left: 0,
} as const;
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    role="progressbar"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="clampedValue ?? undefined"
    :aria-valuetext="ariaValueText"
    :aria-labelledby="ariaLabelledBy"
    data-slot="progress"
    :data-size="size"
    :data-variant="variant"
    v-bind="{ ...progressStateAttributes(status), ...attrs, class: undefined }"
    :class="rootClass"
  >
    <slot>
      <slot name="header">
        <ProgressHeader v-if="$slots.label || $slots.value">
          <ProgressLabel v-if="$slots.label"><slot name="label" /></ProgressLabel>
          <ProgressValue v-if="$slots.value" v-slot="slotProps">
            <slot name="value" v-bind="slotProps" />
          </ProgressValue>
        </ProgressHeader>
      </slot>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </slot>
    <span role="presentation" :style="visuallyHidden">x</span>
  </Primitive>
</template>
