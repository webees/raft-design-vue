<script setup lang="ts">
import type { ClassValue, Ref } from "vue";

import { cn } from "../../lib/cn";
import ScrollAreaGutters from "./ScrollAreaGutters.vue";
import type { ScrollAreaActions, ScrollAreaOwnProps } from "./types";
import { useScrollAreaContainer } from "./use-scroll-area-container";

defineOptions({ name: "RaftScrollArea", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    Omit<ScrollAreaOwnProps, "actionsRef" | "class" | "contentClass" | "contentClassName"> & {
      actionsRef?: Ref<ScrollAreaActions | null> | null;
      contentClass?: string;
      contentClassName?: string;
    }
  >(),
  {
    as: "div",
    fade: false,
    hideDelay: 600,
    orientation: "vertical",
    overscroll: "none",
    size: "medium",
    trigger: "hover",
  },
);

const attrs = useAttrs();
const rootAttrs = computed(() => {
  const bound = { ...attrs };
  delete bound.class;
  delete bound.style;
  return bound;
});

const area = useScrollAreaContainer({
  actionsRef: props.actionsRef || void 0,
  fade: () => props.fade,
  hideDelay: () => props.hideDelay,
  onEdgeChange: (edges) => props.onEdgeChange?.(edges),
  orientation: () => props.orientation,
  overscroll: () => props.overscroll,
  railInset: () => props.railInset ?? null,
  size: () => props.size,
  trigger: () => props.trigger,
});

const setRoot = (element: unknown) => {
  const root = (element as HTMLElement | null) ?? null;
  area.containerRef.value = root;
  area.frameRef.value = root;
};

const setContent = (element: unknown) => {
  const content = (element as HTMLElement | null) ?? null;
  area.contentRef.value = content;
  area.fadeRef.value = content;
};

const hasContentWrapper = computed(
  () =>
    props.contentClass !== undefined ||
    props.contentClassName !== undefined ||
    props.contentStyle !== undefined ||
    props.fade,
);

const rootClass = computed(() =>
  cn(area.blockClassName.value, "r-scroll-area__viewport", attrs.class as ClassValue | undefined),
);

const rootStyle = computed(() => [area.blockStyle.value, props.style]);
const contentClass = computed(() => props.contentClassName ?? props.contentClass);

defineExpose({
  measure: area.measure,
  scrollToElement: area.scrollToElement,
  scrollable: area.scrollable,
});
</script>

<template>
  <component
    :is="props.as"
    :ref="setRoot"
    v-bind="rootAttrs"
    :data-slot="(attrs['data-slot'] as string) ?? 'scroll-area'"
    :class="rootClass"
    :style="rootStyle"
    :tabindex="props.tabIndex ?? (area.scrollable() ? 0 : undefined)"
    @scroll="props.onScroll"
  >
    <ScrollAreaGutters :binding="area.binding" />
    <div
      v-if="hasContentWrapper"
      :ref="setContent"
      data-slot="scroll-area-content"
      :class="cn('r-scroll-area__content', contentClass)"
      :style="props.contentStyle"
    >
      <slot />
    </div>
    <slot v-else />
  </component>
</template>
