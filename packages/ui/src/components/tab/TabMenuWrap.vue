<script setup lang="ts">
import { ContextMenu, ContextMenuTrigger } from "../context-menu/index";

defineOptions({ name: "RaftTabMenuWrap" });

defineProps<{
  enabled?: boolean;
  pressOpenDelay?: number;
}>();
</script>

<template>
  <ContextMenu v-if="enabled" :press-open-delay="pressOpenDelay">
    <ContextMenuTrigger as-child>
      <slot />
    </ContextMenuTrigger>
    <slot name="menu" />
  </ContextMenu>
  <slot v-else />
</template>
