<script setup lang="ts">
import type { StyleValue } from "vue";

import { cn } from "../../lib/cn";
import { toElement } from "../../lib/dom";
import { omitAttrs } from "../../lib/attrs";
import { useHoldsFocusable } from "../../lib/use-holds-focusable";
import ScrollAreaGutters from "../scroll-area/ScrollAreaGutters.vue";
import { useScrollAreaContainer } from "../scroll-area/use-scroll-area-container";
import { activityInboxShell } from "./activity-inbox.recipes";

defineOptions({ name: "RaftActivityInboxViewport", inheritAttrs: false });

const attrs = useAttrs();
const styles = activityInboxShell();
const area = useScrollAreaContainer({ guttersPosition: "absolute", overscroll: "contain" });
const holdsFocusable = useHoldsFocusable(area.containerRef);
const frameClass = computed(() => cn(area.blockClassName.value, styles.frame()));
const viewportClass = computed(() =>
  cn(area.scroller.value, styles.viewport({ class: attrs.class as string | undefined })),
);
const viewportAttrs = computed(() => omitAttrs(attrs, "class", "style"));
const viewportStyle = computed(() => attrs.style as StyleValue);
const gutters = computed(() => ({
  containerRef: area.containerRef,
  rails: area.rails,
  setDragging: area.setDragging,
  setGuttersRef: area.setGuttersRef,
  setXThumbRef: area.setXThumbRef,
  setYThumbRef: area.setYThumbRef,
}));
const tabIndex = computed(() => (holdsFocusable.value ? -1 : area.scrollable() ? 0 : undefined));
const setContainer = (element: unknown) => {
  area.containerRef.value = toElement(element);
};
const setFrame = (element: unknown) => {
  area.frameRef.value = toElement(element);
};

defineExpose({ el: area.containerRef });
</script>

<template>
  <div
    :ref="setFrame"
    data-slot="activity-inbox-viewport-frame"
    :class="frameClass"
    :style="area.blockStyle.value"
  >
    <div
      :ref="setContainer"
      data-slot="activity-inbox-viewport"
      :tabindex="tabIndex"
      v-bind="viewportAttrs"
      :class="viewportClass"
      :style="viewportStyle"
    >
      <slot />
    </div>
    <ScrollAreaGutters :binding="gutters" />
  </div>
</template>
