<script setup lang="ts">
import { CheckboxIndicator as BaseCheckboxIndicator, CheckboxRoot } from "reka-ui";

import CheckboxIndicator from "./CheckboxIndicator.vue";

defineOptions({ name: "RaftCheckbox", inheritAttrs: false });

const {
  modelValue = false,
  shape = "square",
  disabled = false,
  readOnly = false,
} = defineProps<{
  modelValue?: boolean | "indeterminate";
  shape?: "square" | "circle";
  disabled?: boolean;
  readOnly?: boolean;
}>();
const emit = defineEmits<{ "update:modelValue": [value: boolean | "indeterminate"] }>();
const attrs = useAttrs();

const rootClass = computed(() => [
  "relative inline-flex size-5 shrink-0 touch-manipulation items-center justify-center outline-none",
  "rounded-sticker focus-visible:shadow-focus",
  "data-disabled:cursor-not-allowed",
  "after:absolute after:-inset-x-3 after:-inset-y-2 after:content-[''] pointer-coarse:after:-inset-y-3",
  "[label>&]:my-[max(0px,calc((1lh-1.25rem)/2))]",
  "[label>&]:after:-inset-y-[calc(max(0px,(1lh-1.25rem)/2)+4px)]",
  attrs.class as string,
]);

const indeterminate = computed(() => modelValue === "indeterminate");
const checked = computed(() => modelValue === true || indeterminate.value);
const update = (value: boolean | "indeterminate") => {
  if (!readOnly) emit("update:modelValue", value);
};
</script>

<template>
  <CheckboxRoot
    v-bind="{ ...attrs, class: undefined }"
    :model-value="modelValue"
    :disabled="disabled"
    :aria-readonly="readOnly ? 'true' : (attrs['aria-readonly'] as string | undefined)"
    :data-slot="(attrs['data-slot'] as string) ?? 'checkbox'"
    :class="rootClass"
    @update:model-value="update"
  >
    <BaseCheckboxIndicator as-child force-mount>
      <CheckboxIndicator
        class="pointer-events-none"
        :checked="checked"
        :mark="indeterminate ? 'minus' : 'check'"
        :shape="shape"
        :disabled="disabled"
      />
    </BaseCheckboxIndicator>
  </CheckboxRoot>
</template>
