<script setup lang="ts">
import BaseButtonPart from "../../lib/BaseButtonPart.vue";
import { cn } from "../../lib/cn";
import type { FilterChipButtonProps } from "./filter-chip-button";
import { filterChip } from "./filter-chip.variants";

defineOptions({ name: "RaftFilterChipTrigger" });

const props = withDefaults(defineProps<FilterChipButtonProps>(), {
  nativeButton: undefined,
  disabled: false,
  focusableWhenDisabled: false,
  type: undefined,
  as: undefined,
  asChild: false,
});

const triggerClass = computed(() => cn(filterChip().trigger(), props.class));
</script>

<template>
  <BaseButtonPart
    :as="props.as"
    :as-child="props.asChild"
    :native-button="props.nativeButton"
    :disabled="props.disabled"
    :focusable-when-disabled="props.focusableWhenDisabled"
    type="button"
    forced-data-slot="filter-chip-trigger"
    :class="triggerClass"
  >
    <slot />
  </BaseButtonPart>
</template>
