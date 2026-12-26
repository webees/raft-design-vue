<script setup lang="ts">
import { cn } from "../../lib/cn";
import { HelperTextContent, helperTextAttrs } from "../../lib/helper-text";
import { fieldVariants } from "./field.variants";
import { useFieldContext } from "./field-context";

defineOptions({ name: "RaftFieldDescription", inheritAttrs: false });
const attrs = useAttrs();
const slots = useSlots();
const context = useFieldContext();
const rootClass = computed(() => fieldVariants().description({ className: cn(attrs.class) }));
const explicitId = computed(() => attrs.id as string | undefined);
const descriptionId = computed(() => explicitId.value ?? context?.descriptionId);
watch(explicitId, (id) => context?.registerDescriptionId?.(id), { immediate: true });
onBeforeUnmount(() => context?.registerDescriptionId?.(undefined));
const rootAttrs = computed(() => {
  const { class: _class, id, "data-slot": attrSlot, ...rest } = attrs;
  return {
    ...rest,
    ...helperTextAttrs("FieldDescription", slots.default?.()),
    id: descriptionId.value,
    "data-slot": attrSlot ?? "field-description",
  };
});
</script>

<template>
  <div v-bind="rootAttrs" :class="rootClass">
    <HelperTextContent><slot /></HelperTextContent>
  </div>
</template>
