<script setup lang="ts">
import { X } from "lucide-vue-next";

import { cn } from "../../lib/cn";
import ComboboxClear from "../combobox/ComboboxClear.vue";
import { useInFitToolbar } from "../fit-toolbar/use-fit-more";
import type { TagFilterClearProps } from "./tag-filter";
import { useTagFilter } from "./tag-filter-context";
import { tagFilter } from "./tag-filter.recipe";

defineOptions({ name: "RaftTagFilterClear", inheritAttrs: false });

const props = withDefaults(defineProps<TagFilterClearProps>(), {});
const attrs = useAttrs();
const context = useTagFilter();
const inFitToolbar = useInFitToolbar();
const label = computed(() => (attrs["aria-label"] as string | undefined) ?? "Clear");
const classes = computed(() =>
  cn(tagFilter().clear({ className: props.className }), attrs.class as string | undefined),
);
</script>

<template>
  <ComboboxClear
    v-bind="{ ...attrs, class: undefined, 'aria-label': undefined }"
    :label="label"
    :tabindex="inFitToolbar ? undefined : 0"
    data-slot="tag-filter-clear"
    :class="classes"
    @click="context?.refocusTrigger()"
  >
    <X aria-hidden="true" />
  </ComboboxClear>
</template>
