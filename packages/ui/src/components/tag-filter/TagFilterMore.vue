<script setup lang="ts">
import { cn } from "../../lib/cn";
import ComboboxTriggerCount from "../combobox/ComboboxTriggerCount.vue";
import type { TagFilterMoreProps } from "./tag-filter";
import { useTagFilter } from "./tag-filter-context";
import { tagFilter } from "./tag-filter.recipe";

defineOptions({ name: "RaftTagFilterMore", inheritAttrs: false });

const props = withDefaults(defineProps<TagFilterMoreProps>(), {});
const attrs = useAttrs();
const context = useTagFilter();
const classes = computed(() =>
  cn(tagFilter().more({ className: props.className }), attrs.class as string | undefined),
);
</script>

<template>
  <span
    v-bind="{ ...attrs, class: undefined }"
    aria-hidden="true"
    data-slot="tag-filter-more"
    :class="classes"
    @click="context?.triggerRef.value?.click()"
  >
    <ComboboxTriggerCount :count="props.count">+{{ props.count }}</ComboboxTriggerCount>
  </span>
</template>
