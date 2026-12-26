<script setup lang="ts">
import { ContextMenuSubContent } from "reka-ui";

import { contextMenu } from "./context-menu.variants";
import MenuScroll from "../../lib/MenuScroll.vue";
import { cn } from "../../lib/cn";

defineOptions({ name: "RaftContextMenuSubContent", inheritAttrs: false });
const attrs = useAttrs();
withDefaults(
  defineProps<{
    sideOffset?: number;
    alignOffset?: number;
    avoidCollisions?: boolean;
    forceMount?: boolean;
    sticky?: "partial" | "always";
  }>(),
  {
    sideOffset: 4,
    alignOffset: -4,
    avoidCollisions: true,
    sticky: "always",
  },
);
const rootClass = computed(() =>
  contextMenu().content({ class: cn("p-0", attrs.class as string | undefined) }),
);
const vars = {
  "--available-height": "var(--reka-context-menu-content-available-height)",
  "--available-width": "var(--reka-context-menu-content-available-width)",
};
</script>

<template>
  <ContextMenuSubContent
    v-bind="{ ...attrs, class: undefined }"
    data-slot="context-menu-content"
    :side-offset="sideOffset"
    :align-offset="alignOffset"
    :avoid-collisions="avoidCollisions"
    :force-mount="forceMount"
    :sticky="sticky"
    :class="rootClass"
    :style="vars"
  >
    <MenuScroll slot-prefix="context-menu">
      <slot />
    </MenuScroll>
  </ContextMenuSubContent>
</template>
