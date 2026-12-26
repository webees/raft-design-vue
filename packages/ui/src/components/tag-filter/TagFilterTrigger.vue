<script setup lang="ts">
import { ChevronDown } from "lucide-vue-next";

import { cn } from "../../lib/cn";
import { useCombobox, useComboboxSelection } from "../combobox/combobox-context";
import PickerTriggerButton from "../picker-trigger-button/PickerTriggerButton.vue";
import type { TagFilterTriggerProps } from "./tag-filter";
import { useTagFilter } from "./tag-filter-context";
import { tagFilter } from "./tag-filter.recipe";

defineOptions({ name: "RaftTagFilterTrigger", inheritAttrs: false });

const props = withDefaults(defineProps<TagFilterTriggerProps>(), {});
const attrs = useAttrs();
const context = useTagFilter();
const combobox = useCombobox();
const { values } = useComboboxSelection();
const hasValue = computed(() => values.value.length > 0);
const open = computed(() => combobox?.open.value ?? false);
const disabled = computed(() => combobox?.disabled.value ?? false);

const buttonEl = ref<{ el?: HTMLButtonElement | null } | null>(null);

const setTrigger = (value: unknown) => {
  buttonEl.value = value as { el?: HTMLButtonElement | null } | null;
  if (context) context.triggerRef.value = buttonEl.value?.el ?? null;
};

const toggle = () => {
  if (disabled.value) return;
  combobox?.setOpen(!open.value);
};

const classes = computed(() =>
  cn(tagFilter().trigger({ className: props.className }), attrs.class as string | undefined),
);
</script>

<template>
  <PickerTriggerButton
    :ref="setTrigger"
    v-bind="{ ...attrs, class: undefined }"
    :disabled="disabled"
    :has-value="hasValue"
    role="combobox"
    aria-haspopup="listbox"
    :aria-expanded="open"
    :aria-label="props.valueLabel"
    :title="hasValue ? props.valueLabel : undefined"
    :data-popup-open="open ? '' : undefined"
    data-slot="tag-filter-trigger"
    :class="classes"
    @click="toggle"
    @keydown.down.prevent="combobox?.setOpen(true)"
  >
    <slot />
    <span v-if="!hasValue" data-picker-trigger-indicator="">
      <ChevronDown aria-hidden="true" />
    </span>
  </PickerTriggerButton>
</template>
