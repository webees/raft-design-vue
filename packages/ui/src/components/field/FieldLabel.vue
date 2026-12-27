<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";
import { cn } from "../../lib/cn";
import { LabelAsterisk, LabelOptional } from "../label/parts";
import { fieldVariants } from "./field.variants";
import { useFieldContext } from "./field-context";

defineOptions({ name: "RaftFieldLabel", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    required?: boolean;
    optional?: boolean | string;
    size?: "sm" | "md";
    as?: string | Component;
  }>(),
  { as: "label", required: false, optional: false },
);

const attrs = useAttrs();
const context = useFieldContext();
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const rootClass = computed(() =>
  fieldVariants({ size: props.size ?? context?.size ?? "md" }).label({
    className: cn(attrs.class),
  }),
);
const optionalClass = computed(() =>
  typeof props.optional === "string" &&
  /^[\uFF08\u3010\u300C\u300E\u3014\u3016\u3008\u300A]/.test(props.optional)
    ? undefined
    : "ml-1",
);
</script>

<template>
  <Primitive
    :as="as"
    data-slot="field-label"
    :for="context?.controlId"
    v-bind="restAttrs"
    :class="rootClass"
  >
    <slot />
    <LabelAsterisk v-if="required" class="ml-1" />
    <LabelOptional v-if="optional === true" :class="optionalClass" />
    <LabelOptional v-else-if="optional" :class="optionalClass">{{ optional }}</LabelOptional>
  </Primitive>
</template>
