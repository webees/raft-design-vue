<script setup lang="ts">
import { cn } from "../../lib/cn";
import ComboboxChip from "../combobox/ComboboxChip.vue";
import ComboboxChipRemove from "../combobox/ComboboxChipRemove.vue";
import { useInFitToolbar } from "../fit-toolbar/use-fit-more";
import type { TagFilterTagProps } from "./tag-filter";
import { useTagFilter } from "./tag-filter-context";

defineOptions({ name: "RaftTagFilterTag", inheritAttrs: false });

const props = withDefaults(defineProps<TagFilterTagProps>(), {});
const attrs = useAttrs();
const context = useTagFilter();
const inFitToolbar = useInFitToolbar();
const classes = computed(() => cn("min-w-14", props.className, attrs.class as string | undefined));
</script>

<template>
  <ComboboxChip
    v-bind="{ ...attrs, class: undefined }"
    data-slot="tag-filter-tag"
    size="sm"
    :value="props.value"
    :title="props.title"
    :class="classes"
  >
    <span class="min-w-0 truncate"><slot /></span>
    <ComboboxChipRemove
      :value="props.value"
      :label="props.removeLabel"
      :tabindex="-1"
      :data-fit-pointer-only="inFitToolbar ? '' : undefined"
      @click="context?.refocusTrigger()"
    />
  </ComboboxChip>
</template>
