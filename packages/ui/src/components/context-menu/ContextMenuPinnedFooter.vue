<script setup lang="ts">
import MenuPinnedFooter from "../../lib/MenuPinnedFooter.vue";
import { cn } from "../../lib/cn";
import { contextMenu } from "./context-menu.variants";
import { ContextMenuSeparator } from "./parts";

defineOptions({ name: "RaftContextMenuPinnedFooter", inheritAttrs: false });

const props = withDefaults(defineProps<{ className?: string }>(), {});
const attrs = useAttrs();
const style = contextMenu();
const footerClass = computed(() =>
  style.pinnedFooter({ class: cn(props.className, attrs.class as string | undefined) }),
);
</script>

<template>
  <MenuPinnedFooter
    v-bind="{ ...attrs, class: undefined }"
    slot-prefix="context-menu"
    :separator="ContextMenuSeparator"
    :footer-class="footerClass"
    :separator-class="style.pinnedFooterSeparator()"
  >
    <slot />
  </MenuPinnedFooter>
</template>
