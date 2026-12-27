<script setup lang="ts">
import { Checkbox } from "../checkbox";
import { messageMultiSelect } from "./message-multi-select.recipe";

defineOptions({ name: "RaftMessageMultiSelectCheckbox", inheritAttrs: false });

const {
  class: className,
  modelValue,
  disabled = false,
  ariaLabel,
} = defineProps<{
  class?: string;
  modelValue?: boolean | "indeterminate";
  disabled?: boolean;
  ariaLabel?: string;
}>();
const emit = defineEmits<{ "update:modelValue": [value: boolean | "indeterminate"] }>();
const attrs = useAttrs();

const classes = computed(() => messageMultiSelect().checkbox({ className }));
const dataSlot = computed(
  () => (attrs["data-slot"] as string | undefined) ?? "message-multi-select-checkbox",
);
const shape = computed(() => (attrs.shape as "circle" | "square" | undefined) ?? "square");
</script>

<template>
  <Checkbox
    v-bind="attrs"
    :data-slot="dataSlot"
    :class="classes"
    :model-value="modelValue ?? false"
    :disabled="disabled"
    :shape="shape"
    :aria-label="ariaLabel"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
