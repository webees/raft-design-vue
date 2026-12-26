<script setup lang="ts">
import { CollapsibleContent } from "reka-ui";

import { sidebarSectionRecipe } from "./sidebar-section.recipe";

defineOptions({ name: "RaftSidebarSectionEmpty", inheritAttrs: false });

const attrs = useAttrs();
const rootClass = computed(() =>
  sidebarSectionRecipe().sidebarSectionEmpty({ class: attrs.class as string | undefined }),
);
</script>

<template>
  <CollapsibleContent
    data-slot="sidebar-section-empty"
    :class="rootClass"
    v-bind="{ ...attrs, class: undefined }"
  >
    <slot />
  </CollapsibleContent>
</template>
