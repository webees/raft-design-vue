<script setup lang="ts">
import { HelperTextContent, helperTextAttrs } from "../../lib/helper-text";
import { select } from "./select.variants";
import { useSelectItemParts } from "./select-context";

defineOptions({ name: "RaftSelectItemDescription", inheritAttrs: false });

const attrs = useAttrs();
const slots = useSlots();
const parts = useSelectItemParts();
const generatedId = useId();
const descriptionId = computed(() => (attrs.id as string | undefined) ?? generatedId);

onMounted(() => {
  if (parts) parts.descriptionId.value = descriptionId.value;
});
onBeforeUnmount(() => {
  if (parts) parts.descriptionId.value = undefined;
});
const descriptionClass = computed(() =>
  select().itemDescription({ className: attrs.class as string }),
);
const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    ...helperTextAttrs("SelectItemDescription", slots.default?.()),
    "data-slot": (rest["data-slot"] as string | undefined) ?? "select-item-description",
    id: descriptionId.value,
    class: descriptionClass.value,
  };
});
</script>

<template>
  <span v-bind="rootAttrs">
    <HelperTextContent><slot /></HelperTextContent>
  </span>
</template>
