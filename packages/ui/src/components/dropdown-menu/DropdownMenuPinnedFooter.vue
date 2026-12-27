<script setup lang="ts">
import MenuPinnedFooter from "../../lib/MenuPinnedFooter.vue";
import { cn } from "../../lib/cn";
import { dropdownMenu } from "./dropdown-menu.variants";
import { DropdownMenuSeparator } from "./parts";

defineOptions({ name: "RaftDropdownMenuPinnedFooter", inheritAttrs: false });

const props = withDefaults(defineProps<{ className?: string }>(), {});
const attrs = useAttrs();
const style = dropdownMenu();
const footerClass = computed(() =>
  style.pinnedFooter({ class: cn(props.className, attrs.class as string | undefined) }),
);
</script>

<template>
  <MenuPinnedFooter
    v-bind="{ ...attrs, class: undefined }"
    slot-prefix="dropdown-menu"
    :separator="DropdownMenuSeparator"
    :footer-class="footerClass"
    :separator-class="style.pinnedFooterSeparator()"
  >
    <slot />
  </MenuPinnedFooter>
</template>
