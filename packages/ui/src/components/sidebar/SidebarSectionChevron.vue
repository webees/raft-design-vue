<script setup lang="ts">
import { ChevronRight } from "lucide-vue-next";

import { cn } from "../../lib/cn";
import { sidebarSectionRecipe } from "./sidebar-section.recipe";

defineOptions({ name: "RaftSidebarSectionChevron", inheritAttrs: false });

const attrs = useAttrs();
const styles = sidebarSectionRecipe();
</script>

<template>
  <span :class="styles.sidebarSectionChevronSlot()" aria-hidden="true">
    <ChevronRight
      data-slot="sidebar-section-chevron"
      :class="cn('size-3', attrs.class as string | undefined)"
      v-bind="{ ...attrs, class: undefined }"
    />
  </span>
</template>
