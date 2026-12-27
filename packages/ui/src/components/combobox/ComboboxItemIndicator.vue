<script setup lang="ts">
import { ComboboxItemIndicator } from "reka-ui";
import { Check } from "lucide-vue-next";
import { combobox } from "./combobox.recipe";
import { cn } from "../../lib/cn";
defineOptions({ name: "RaftComboboxItemIndicator", inheritAttrs: false });
const props = withDefaults(defineProps<{ className?: string }>(), {});
const attrs = useAttrs();
const classes = computed(() =>
  cn(combobox().itemIndicator(), props.className, attrs.class as string),
);
</script>

<template>
  <ComboboxItemIndicator
    v-bind="{ ...attrs, class: undefined }"
    data-slot="combobox-item-indicator"
    :class="classes"
  >
    <slot><Check aria-hidden="true" class="size-3.5 shrink-0 stroke-[1.5]" /></slot>
  </ComboboxItemIndicator>
</template>
