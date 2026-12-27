<script setup lang="ts">
import { ContextMenuSub } from "reka-ui";
import { provideContextMenuPoint } from "./context-menu-point";

defineOptions({ name: "RaftContextMenuSubmenu", inheritAttrs: false });

const attrs = useAttrs();
provideContextMenuPoint(ref(null));
</script>

<template>
  <ContextMenuSub
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'context-menu-submenu'"
  >
    <slot />
  </ContextMenuSub>
</template>
