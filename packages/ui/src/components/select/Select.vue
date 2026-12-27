<script setup lang="ts">
import { SelectRoot, type AcceptableValue } from "reka-ui";
import { provideSelectChrome, provideSelectItems, type SelectItems } from "./select-context";
import { provideSelectActionState, SelectAction } from "./select-action";
import type { SelectChrome } from "./select.variants";
import { useDisclosureRoot } from "../../lib/use-disclosure-state";

defineOptions({ name: "RaftSelect", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue?:
      | string
      | number
      | bigint
      | Record<string, unknown>
      | null
      | readonly (string | number | bigint | Record<string, unknown> | null)[];
    defaultValue?:
      | string
      | number
      | bigint
      | Record<string, unknown>
      | null
      | readonly (string | number | bigint | Record<string, unknown> | null)[];
    open?: boolean;
    defaultOpen?: boolean;
    disabled?: boolean;
    multiple?: boolean;
    name?: string;
    required?: boolean;
    dir?: "ltr" | "rtl";
    chrome?: SelectChrome;
    items?: SelectItems;
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    open: undefined,
    defaultOpen: false,
    disabled: false,
    multiple: false,
    required: false,
    chrome: "default",
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: unknown];
  "update:open": [open: boolean];
}>();
const { open: currentOpen, update: updateOpen } = useDisclosureRoot(props, emit);
const uncontrolledValue = ref<AcceptableValue | AcceptableValue[]>(
  Array.isArray(props.defaultValue)
    ? ([...props.defaultValue] as AcceptableValue[])
    : ((props.defaultValue ?? (props.multiple ? [] : null)) as AcceptableValue),
);
const currentValue = computed<AcceptableValue | AcceptableValue[]>(() => {
  const value = props.modelValue !== undefined ? props.modelValue : uncontrolledValue.value;
  return Array.isArray(value) ? ([...value] as AcceptableValue[]) : (value as AcceptableValue);
});

provideSelectChrome(toRef(props, "chrome"));
provideSelectItems(toRef(props, "items"));
const actionState = provideSelectActionState();

function onModel(value: unknown) {
  const action = Array.isArray(value)
    ? value.find((entry) => entry instanceof SelectAction)
    : value instanceof SelectAction
      ? value
      : null;
  if (action instanceof SelectAction) {
    actionState.close ??= action.close;
    action.run();
    return;
  }
  actionState.close = undefined;
  uncontrolledValue.value = value as AcceptableValue | AcceptableValue[];
  emit("update:modelValue", value);
}

function onOpenChange(open: boolean) {
  const closeOnAction = actionState.close;
  actionState.close = undefined;
  if (!open && closeOnAction === false) return;
  updateOpen(open);
}
</script>

<template>
  <SelectRoot
    :model-value="currentValue"
    :open="currentOpen"
    :default-open="defaultOpen"
    :disabled="disabled"
    :name="name"
    :required="required"
    :dir="dir"
    data-slot="select"
    :data-chrome="chrome"
    v-bind="$attrs"
    @update:model-value="onModel"
    @update:open="onOpenChange"
  >
    <slot />
  </SelectRoot>
</template>
