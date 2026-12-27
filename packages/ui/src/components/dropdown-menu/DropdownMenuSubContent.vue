<script setup lang="ts">
import { DropdownMenuSubContent } from "reka-ui";
import { useDropdownContent } from "./use-dropdown-content";
import MenuScrollContent from "../../lib/MenuScrollContent.vue";

defineOptions({ name: "RaftDropdownMenuSubContent", inheritAttrs: false });

withDefaults(
  defineProps<{
    sideOffset?: number;
    align?: "start" | "center" | "end";
    alignOffset?: number;
    avoidCollisions?: boolean;
    forceMount?: boolean;
    sticky?: "partial" | "always";
  }>(),
  {
    sideOffset: 4,
    align: "start",
    alignOffset: -4,
    avoidCollisions: true,
    forceMount: undefined,
    sticky: "always",
  },
);

const { positionerClass, contentClass, contentAttrs, vars } = useDropdownContent();
</script>

<template>
  <DropdownMenuSubContent
    v-bind="contentAttrs"
    :side-offset="sideOffset"
    :align="align"
    :align-offset="alignOffset"
    :avoid-collisions="avoidCollisions"
    :sticky="sticky"
    :force-mount="forceMount"
    :class="positionerClass"
  >
    <MenuScrollContent slot-prefix="dropdown-menu" :class="contentClass" :style="vars">
      <slot />
    </MenuScrollContent>
  </DropdownMenuSubContent>
</template>
