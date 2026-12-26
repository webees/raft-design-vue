<script setup lang="ts">
import { cn } from "../../lib/cn";
import { useComboboxSelection } from "../combobox/combobox-context";
import type { TagFilterProps } from "./tag-filter";
import { provideTagFilter } from "./tag-filter-context";
import { tagFilter } from "./tag-filter.recipe";

defineOptions({ name: "RaftTagFilter", inheritAttrs: false });

const props = withDefaults(defineProps<TagFilterProps>(), { wrap: false });
const attrs = useAttrs();
const { values } = useComboboxSelection();
const hasValue = computed(() => values.value.length > 0);

const triggerRef = ref<HTMLButtonElement | null>(null);
let refocusPending = false;
const refocusTrigger = () => {
  if (refocusPending) return;
  refocusPending = true;
  nextTick(() => {
    if (!refocusPending) return;
    refocusPending = false;
    triggerRef.value?.focus();
  });
};
provideTagFilter({ triggerRef, refocusTrigger });

const classes = computed(() =>
  cn(tagFilter().root({ className: props.className }), attrs.class as string | undefined),
);
</script>

<template>
  <div
    v-bind="{ ...attrs, class: undefined }"
    role="group"
    :aria-label="name"
    data-slot="tag-filter"
    :data-has-value="hasValue ? '' : undefined"
    :data-active="hasValue ? '' : undefined"
    :data-wrap="wrap ? '' : undefined"
    :class="classes"
  >
    <slot />
  </div>
</template>
