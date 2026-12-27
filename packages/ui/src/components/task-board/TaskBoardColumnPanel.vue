<script setup lang="ts">
import { CollapsibleContent } from "reka-ui";
import { taskBoardColumn } from "./task-board.variants";

defineOptions({ name: "RaftTaskBoardColumnPanel", inheritAttrs: false });
withDefaults(defineProps<{ forceMount?: boolean }>(), { forceMount: false });
const attrs = useAttrs();
const panelClass = computed(() => taskBoardColumn().panel({ className: attrs.class as string }));
const slotName = computed(
  () => (attrs["data-slot"] as string | undefined) ?? "task-board-column-panel",
);
</script>

<template>
  <CollapsibleContent
    v-bind="{ ...attrs, class: undefined }"
    :force-mount="forceMount"
    :data-slot="slotName"
    :class="panelClass"
  >
    <slot />
  </CollapsibleContent>
</template>
