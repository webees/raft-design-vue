<script setup lang="ts">
import ScrollArea from "../scroll-area/ScrollArea.vue";
import { omitAttrs } from "../../lib/attrs";
import { tasksPanel } from "./tasks-panel.variants";

defineOptions({ name: "RaftTasksPanelViewport", inheritAttrs: false });

const props = defineProps<{
  orientation?: "vertical" | "horizontal" | "both";
  overscroll?: "contain" | "auto";
}>();
const attrs = useAttrs();
const scrollAttrs = computed(() => omitAttrs(attrs, "class"));
const rootClass = computed(() => tasksPanel().viewport({ className: attrs.class as string }));
const slotName = computed(
  () => (attrs["data-slot"] as string | undefined) ?? "tasks-panel-viewport",
);
</script>

<template>
  <ScrollArea
    v-bind="scrollAttrs"
    :data-slot="slotName"
    :orientation="props.orientation ?? 'both'"
    :overscroll="props.overscroll ?? 'contain'"
    :class="rootClass"
  >
    <slot />
  </ScrollArea>
</template>
