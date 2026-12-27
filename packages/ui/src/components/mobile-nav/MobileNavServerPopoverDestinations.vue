<script setup lang="ts">
import type { VNode } from "vue";
import { Comment, Fragment, Static, Text } from "vue";

import { cn } from "../../lib/cn";
import { VNodeList } from "../../lib/vnode-list";
import { mobileNavServer } from "./mobile-nav-server.recipe";

defineOptions({ name: "RaftMobileNavServerPopoverDestinations", inheritAttrs: false });

const attrs = useAttrs();
const slots = useSlots();

/** Count elements the way React's Children does: look inside fragments, skip text. */
function countElements(nodes: unknown): number {
  if (Array.isArray(nodes)) {
    return nodes.reduce((total, node) => total + countElements(node), 0);
  }
  if (!nodes || typeof nodes !== "object") return 0;
  const node = nodes as VNode;
  if (node.type === Fragment) return countElements(node.children);
  if (node.type === Comment || node.type === Text || node.type === Static) return 0;
  return 1;
}

const items = computed(() => (slots.default?.() ?? []) as VNode[]);
const layout = computed(() => (countElements(items.value) > 4 ? "grid" : "row"));
</script>

<template>
  <div
    v-bind="{ ...attrs, class: undefined }"
    role="group"
    :data-slot="
      (attrs['data-slot'] as string | undefined) ?? 'mobile-nav-server-popover-destinations'
    "
    :data-layout="layout"
    :class="mobileNavServer().destinations({ class: cn(attrs.class as string | undefined) })"
  >
    <VNodeList :nodes="items" />
  </div>
</template>
