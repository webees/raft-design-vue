<script setup lang="ts">
import { CollapsibleTrigger } from "reka-ui";
import { ChevronRight } from "lucide-vue-next";

import { omitAttrs } from "../../lib/attrs";
import { callHandlers } from "../../lib/call-handlers";
import { sidebarSectionRecipe } from "./sidebar-section.recipe";
import SidebarSectionControl from "./SidebarSectionControl.vue";

defineOptions({ name: "RaftSidebarSectionEndChevron", inheritAttrs: false });

const attrs = useAttrs();
const endChevronClass = computed(() =>
  sidebarSectionRecipe().sidebarSectionEndChevron({ class: attrs.class as string | undefined }),
);
const forwardedAttrs = computed(() => omitAttrs(attrs, "class", "onMousedown", "onMouseDown"));
const keepFocus = (event: MouseEvent) => {
  event.preventDefault();
  callHandlers(attrs.onMousedown ?? attrs.onMouseDown, event);
};
</script>

<template>
  <CollapsibleTrigger as-child>
    <SidebarSectionControl
      data-end-chevron=""
      :tabindex="-1"
      aria-hidden="true"
      :class="endChevronClass"
      v-bind="forwardedAttrs"
      @mousedown="keepFocus"
    >
      <ChevronRight />
    </SidebarSectionControl>
  </CollapsibleTrigger>
</template>
