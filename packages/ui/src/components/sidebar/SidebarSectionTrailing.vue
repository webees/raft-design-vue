<script setup lang="ts">
import { sidebarSectionRecipe } from "./sidebar-section.recipe";

defineOptions({ name: "RaftSidebarSectionTrailing", inheritAttrs: false });

const attrs = useAttrs();
const rootClass = computed(() =>
  sidebarSectionRecipe().sidebarSectionTrailing({ class: attrs.class as string | undefined }),
);
</script>

<template>
  <div
    data-slot="sidebar-section-trailing"
    :class="rootClass"
    v-bind="{ ...attrs, class: undefined }"
  >
    <slot />
  </div>
</template>
