<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";
import { cn } from "../../lib/cn";
import { fieldVariants } from "./field.variants";
import { useFieldContext } from "./field-context";

defineOptions({ name: "RaftFieldItem", inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    size?: "sm" | "md";
    as?: string | Component;
    asChild?: boolean;
  }>(),
  { as: "div", asChild: false },
);
const attrs = useAttrs();
const context = useFieldContext();
const rootClass = computed(() =>
  fieldVariants({ size: props.size ?? context?.size ?? "md" }).item({
    className: cn(attrs.class),
  }),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    data-slot="field-item"
    v-bind="restAttrs"
    :class="rootClass"
  >
    <slot />
  </Primitive>
</template>
