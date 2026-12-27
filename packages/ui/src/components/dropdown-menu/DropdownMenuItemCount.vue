<script setup lang="ts">
import { Badge } from "../badge/index";
import type { BadgeAppearance, BadgeVariant } from "../badge/index";
import { dropdownMenu } from "./dropdown-menu.variants";

defineOptions({ name: "RaftDropdownMenuItemCount", inheritAttrs: false });

defineProps<{
  appearance?: BadgeAppearance;
  variant?: BadgeVariant;
  as?: string;
  asChild?: boolean;
}>();

const attrs = useAttrs();
const countClass = computed(() =>
  dropdownMenu().itemCount({ className: attrs.class as string | undefined }),
);
</script>

<template>
  <Badge
    v-bind="{ ...attrs, class: undefined }"
    data-slot="dropdown-menu-item-count"
    :appearance="appearance"
    :variant="variant"
    :as="as"
    :as-child="asChild"
    :class="countClass"
  >
    <slot />
  </Badge>
</template>
