<script setup lang="ts">
import { Check } from "lucide-vue-next";
import { SelectItemIndicator } from "reka-ui";
import { select } from "./select.variants";

defineOptions({ name: "RaftSelectItemIndicator", inheritAttrs: false });

const attrs = useAttrs();
const indicatorClass = computed(() => select().itemIndicator({ className: attrs.class as string }));
</script>

<template>
  <SelectItemIndicator
    v-bind="{ ...attrs, class: undefined }"
    :class="indicatorClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'select-item-indicator'"
  >
    <slot><Check aria-hidden="true" class="size-3 shrink-0" /></slot>
  </SelectItemIndicator>
</template>
