<script setup lang="ts">
import { cn } from "../../lib/cn";
import { fieldVariants } from "./field.variants";
import { useFieldPartId, useFieldState } from "./field-context";

defineOptions({ name: "RaftFieldError", inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    id?: string;
    role?: "alert" | "status";
    match?: boolean | string;
    forceMount?: boolean;
    forceShow?: boolean;
  }>(),
  { role: "alert", match: void 0, forceMount: false, forceShow: false },
);
const { attrs, context, explicitId, field } = useFieldState(() => props.id);
useFieldPartId(explicitId, context?.registerErrorId);
const visible = computed(() => {
  if (props.forceMount || props.forceShow || props.match === true) return true;
  if (props.match === false || field?.disabled.value) return false;
  if (typeof props.match === "string") {
    const state = field?.validity.value as unknown as Record<string, boolean | null> | undefined;
    return state?.[props.match] === true;
  }
  return field?.invalid.value ?? context?.invalid ?? false;
});
const errors = computed(() => field?.errors.value ?? []);
const rootClass = computed(() => fieldVariants().error({ className: cn(attrs.class) }));
const rootAttrs = computed(() => {
  const { class: _class, "data-slot": attrSlot, ...rest } = attrs;
  return {
    ...rest,
    id: explicitId.value ?? context?.errorId,
    role: props.role,
    "data-slot": attrSlot ?? "field-error",
  };
});
</script>

<template>
  <div v-if="visible" v-bind="rootAttrs" :class="rootClass"><slot :errors="errors" /></div>
</template>
