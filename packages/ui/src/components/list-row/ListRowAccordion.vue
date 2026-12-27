<script setup lang="ts">
import { AccordionRoot } from "reka-ui";
import { listRow } from "./list-row.variants";

defineOptions({ name: "RaftListRowAccordion", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue?: string | string[];
    defaultValue?: string | string[];
    multiple?: boolean;
    type?: "single" | "multiple";
    collapsible?: boolean;
    disabled?: boolean;
    unmountOnHide?: boolean;
    dir?: "ltr" | "rtl";
    as?: string;
    asChild?: boolean;
    class?: string;
  }>(),
  {
    multiple: false,
    collapsible: true,
    disabled: false,
    asChild: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string | string[] | undefined];
}>();

const attrs = useAttrs();
const styles = listRow();
const rootClass = computed(() => styles.group({ className: props.class }));
const resolvedType = computed(() => props.type ?? (props.multiple ? "multiple" : "single"));
</script>

<template>
  <AccordionRoot
    v-bind="{ ...attrs, class: undefined }"
    :model-value="modelValue"
    :default-value="defaultValue"
    :type="resolvedType"
    :collapsible="collapsible"
    :disabled="disabled"
    :unmount-on-hide="unmountOnHide"
    :dir="dir"
    :as="as"
    :as-child="asChild"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'list-row-group'"
    :class="rootClass"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <slot />
  </AccordionRoot>
</template>
