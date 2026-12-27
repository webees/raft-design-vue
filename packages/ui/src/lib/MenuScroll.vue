<script setup lang="ts">
import { shallowRef } from "vue";

import ScrollArea from "../components/scroll-area/ScrollArea.vue";
import { providePinnedFooterHost } from "./menu-scroll-context";
import { useOverflowFade } from "./use-overflow-fade";

defineOptions({ name: "RaftMenuScroll" });

const props = defineProps<{
  /** The menu's `data-slot` prefix: `dropdown-menu` or `context-menu`. */
  slotPrefix: string;
}>();

const host = shallowRef<HTMLElement | null>(null);
providePinnedFooterHost(host);
const { fade, onEdgeChange } = useOverflowFade();
const setHost = (value: unknown) => {
  host.value = (value as HTMLElement | null) ?? null;
};
</script>

<template>
  <ScrollArea
    :data-slot="`${props.slotPrefix}-scroll`"
    role="group"
    :tab-index="-1"
    :fade="fade"
    :on-edge-change="onEdgeChange"
    overscroll="contain"
    class="min-h-0 scroll-py-6"
    content-class="flex flex-col p-1"
  >
    <slot />
  </ScrollArea>
  <div
    :ref="setHost"
    :data-slot="`${props.slotPrefix}-pinned-footer-host`"
    class="flex shrink-0 flex-col"
  />
</template>
