<script setup lang="ts">
import { defineComponent, type VNodeChild } from "vue";

import { omitAttrs } from "../../lib/attrs";
import { cn } from "../../lib/cn";
import ScrollArea from "../scroll-area/ScrollArea.vue";
import { filterChipRow } from "./filter-chip.variants";

defineOptions({ name: "RaftFilterChipRow", inheritAttrs: false });
const props = defineProps<{ ariaLabel: string; end?: VNodeChild }>();
const attrs = useAttrs();
const restAttrs = computed(() => omitAttrs(attrs, "class", "data-slot", "role", "aria-label"));
const role = computed(() => (attrs.role as string | undefined) ?? "group");
const ariaLabel = computed(() => (attrs["aria-label"] as string | undefined) ?? props.ariaLabel);
const { root, strip, stripContent, end: endSlot } = filterChipRow();
const RenderedNode = defineComponent({
  name: "RaftFilterChipRowEnd",
  props: { node: { type: null, default: undefined } },
  setup: (nodeProps) => () => nodeProps.node as VNodeChild,
});
</script>

<template>
  <div
    v-bind="restAttrs"
    :role="role"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'filter-chip-row'"
    :aria-label="ariaLabel"
    :class="cn(root(), attrs.class as string | undefined)"
  >
    <ScrollArea
      orientation="horizontal"
      overscroll="contain"
      size="small"
      trigger="scroll"
      :tab-index="-1"
      data-slot="filter-chip-row-strip"
      :class="strip()"
      :content-class="stripContent()"
    >
      <slot />
    </ScrollArea>
    <div v-if="end" data-slot="filter-chip-row-end" :class="endSlot()">
      <RenderedNode :node="end" />
    </div>
  </div>
</template>
