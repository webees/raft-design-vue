<script setup lang="ts">
import { X } from "lucide-vue-next";
import BaseButtonPart from "../../lib/BaseButtonPart.vue";
import { cn } from "../../lib/cn";
import type { FilterChipRemoveProps } from "./filter-chip-button";
import { filterChip } from "./filter-chip.variants";

defineOptions({ name: "RaftFilterChipRemove" });

const props = withDefaults(defineProps<FilterChipRemoveProps>(), {
  nativeButton: undefined,
  disabled: false,
  focusableWhenDisabled: false,
  type: undefined,
  as: undefined,
  asChild: false,
});

const removeClass = computed(() => cn(filterChip().remove(), props.class));
const defaults = computed(() => ({ "aria-label": props.label }));
</script>

<template>
  <BaseButtonPart
    :as="props.as"
    :as-child="props.asChild"
    :native-button="props.nativeButton"
    :disabled="props.disabled"
    :focusable-when-disabled="props.focusableWhenDisabled"
    type="button"
    :defaults="defaults"
    forced-data-slot="filter-chip-remove"
    :class="removeClass"
  >
    <slot><X aria-hidden="true" /></slot>
  </BaseButtonPart>
</template>
