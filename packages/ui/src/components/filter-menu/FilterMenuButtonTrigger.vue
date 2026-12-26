<script setup lang="ts">
import { ChevronDown, ListFilter } from "lucide-vue-next";

import { omitAttrs } from "../../lib/attrs";
import FitToolbarPicker from "../fit-toolbar/FitToolbarPicker.vue";
import { useInFitToolbar } from "../fit-toolbar/fit-toolbar-context";
import PickerTriggerButton from "../picker-trigger-button/PickerTriggerButton.vue";

defineOptions({ name: "RaftFilterMenuButtonTrigger", inheritAttrs: false });

const props = defineProps<{
  label: string;
  ariaLabel?: string;
  labelOrder?: number;
  class?: string;
  activate?: (event: MouseEvent) => void;
}>();

const attrs = useAttrs();
const inFitToolbar = useInFitToolbar();
const restAttrs = computed(() => omitAttrs(attrs, "class"));
const triggerEl = ref<HTMLElement | null>(null);
const setTrigger = (target: unknown) => {
  triggerEl.value = (target as { el?: HTMLElement | null } | null)?.el ?? null;
};

defineExpose({ el: triggerEl });
</script>

<template>
  <FitToolbarPicker
    v-if="inFitToolbar"
    :ref="setTrigger"
    :label-order="props.labelOrder"
    :name="props.ariaLabel"
    data-slot="filter-menu-button"
    v-bind="restAttrs"
    :class="props.class"
    @click="props.activate?.($event)"
  >
    <template #icon><ListFilter aria-hidden="true" data-icon="inline-start" /></template>
    {{ props.label }}
  </FitToolbarPicker>
  <PickerTriggerButton
    v-else
    :ref="setTrigger"
    :aria-label="props.ariaLabel"
    data-slot="filter-menu-button"
    v-bind="restAttrs"
    :class="props.class"
    @click="props.activate?.($event)"
  >
    <ListFilter aria-hidden="true" data-icon="inline-start" />
    {{ props.label }}
    <span data-picker-trigger-indicator="" aria-hidden="true"><ChevronDown /></span>
  </PickerTriggerButton>
</template>
