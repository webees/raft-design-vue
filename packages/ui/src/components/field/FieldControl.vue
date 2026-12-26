<script setup lang="ts">
import type { Component } from "vue";
import { FieldControl as RekaFieldControl } from "reka-ui";
import { useFieldPartId, useFieldState } from "./field-context";

defineOptions({ name: "RaftFieldControl", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    id?: string;
    modelValue?: string | number;
    defaultValue?: string | number;
    as?: string | Component;
    asChild?: boolean;
  }>(),
  { as: "input", asChild: false },
);
const emit = defineEmits<{ "update:modelValue": [value: string] }>();
const { attrs, context, explicitId, field } = useFieldState(() => props.id);
useFieldPartId(explicitId, context?.registerControlId);

const fieldDescribedBy = computed(() => {
  const invalid = field?.invalid.value ?? context?.invalid ?? false;
  return invalid ? context?.errorId : context?.descriptionId;
});

const controlAttrs = computed(() => {
  const { "aria-describedby": consumerDescribedBy, ...rest } = attrs;
  return {
    ...rest,
    as: props.as,
    asChild: props.asChild,
    id: props.id ?? context?.controlId,
    ...(props.modelValue !== undefined ? { modelValue: props.modelValue } : {}),
    ...(props.defaultValue !== undefined ? { defaultValue: props.defaultValue } : {}),
    "data-slot": (attrs["data-slot"] as string | undefined) ?? "field-control",
    "aria-describedby":
      [consumerDescribedBy, fieldDescribedBy.value].filter(Boolean).join(" ") || undefined,
  };
});
</script>

<template>
  <RekaFieldControl
    v-bind="controlAttrs"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <slot />
  </RekaFieldControl>
</template>
