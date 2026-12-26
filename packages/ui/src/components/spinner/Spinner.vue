<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";

import { primitivePartAttrs } from "../../lib/primitive-part";
import { spinnerVariants, type SpinnerSize, type SpinnerVariant } from "./spinner.variants";

defineOptions({ name: "RaftSpinner", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    size?: SpinnerSize;
    variant?: SpinnerVariant;
    label?: string;
    as?: string | Component;
  }>(),
  {
    size: "sm",
    variant: "default",
    label: "Loading",
    as: "span",
  },
);

const attrs = useAttrs();
const styles = computed(() => spinnerVariants({ size: props.size, variant: props.variant }));
const rootClass = computed(() =>
  styles.value.root({ className: attrs.class as string | undefined }),
);
const ringClass = computed(() => styles.value.ring());
const pixelClass = computed(() => styles.value.pixel());
const rootAttrs = computed(() =>
  primitivePartAttrs(attrs, "spinner", {
    role: "status",
    "aria-label": props.label,
    "data-size": props.size,
  }),
);
</script>

<template>
  <Primitive
    :as="props.as"
    v-bind="rootAttrs"
    :class="rootClass"
  >
    <span data-spinner-grid aria-hidden="true" :class="ringClass">
      <span data-spinner-pixel :class="pixelClass" />
      <span data-spinner-pixel :class="pixelClass" />
      <span data-spinner-pixel :class="pixelClass" />
      <span data-spinner-pixel :class="pixelClass" />
    </span>
  </Primitive>
</template>
