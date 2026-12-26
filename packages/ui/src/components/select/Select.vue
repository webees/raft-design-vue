<script setup lang="ts">
import { SelectRoot } from "reka-ui";
import {
  provideSelectChrome,
  provideSelectFit,
  provideSelectItems,
  type SelectItems,
} from "./select-context";
import { SelectAction } from "./select-action";
import type { SelectChrome } from "./select.variants";
import { useDisclosureRoot } from "../../lib/use-disclosure-state";

defineOptions({ name: "RaftSelect", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | bigint | Record<string, unknown> | null;
    defaultValue?: string | number | bigint | Record<string, unknown> | null;
    open?: boolean;
    defaultOpen?: boolean;
    disabled?: boolean;
    name?: string;
    required?: boolean;
    dir?: "ltr" | "rtl";
    chrome?: SelectChrome;
    fit?: boolean;
    items?: SelectItems;
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    open: undefined,
    defaultOpen: false,
    disabled: false,
    required: false,
    chrome: "default",
    fit: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: unknown];
  "update:open": [open: boolean];
}>();
const { open: currentOpen, update: updateOpen } = useDisclosureRoot(props, emit);

provideSelectChrome(toRef(props, "chrome"));
provideSelectFit(toRef(props, "fit"));
provideSelectItems(toRef(props, "items"));

function onModel(value: unknown) {
  if (value instanceof SelectAction) {
    value.run();
    if (value.close) updateOpen(false);
    return;
  }
  emit("update:modelValue", value);
}
</script>

<template>
  <SelectRoot
    :model-value="modelValue"
    :default-value="defaultValue"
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
    @update:open="updateOpen"
  >
    <slot />
  </SelectRoot>
</template>
