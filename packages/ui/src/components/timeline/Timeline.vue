<script setup lang="ts">
import { normalizeStyle, type StyleValue } from "vue";

import { cn } from "../../lib/cn";

defineOptions({ name: "RaftTimeline", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    size?: "sm" | "md" | "lg";
    itemPlacement?: "left" | "right";
    horizontal?: boolean;
    iconSize?: number;
    class?: string;
  }>(),
  { size: "md", itemPlacement: "left", horizontal: false, iconSize: undefined },
);

const attrs = useAttrs();

const rootClass = computed(() =>
  cn(
    "r-timeline",
    `r-timeline--${props.size}`,
    props.horizontal ? "r-timeline--horizontal" : `r-timeline--${props.itemPlacement}`,
    props.class,
  ),
);

const mergedStyle = computed<StyleValue>(() => {
  const base = normalizeStyle(attrs.style);
  if (props.iconSize === undefined) return base;
  const size = { "--r-timeline-custom-icon-size": `${props.iconSize}px` };
  if (Array.isArray(base)) return [...base, size];
  return base && typeof base === "object" ? { ...base, ...size } : size;
});
const restAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <ol
    data-slot="timeline"
    :class="rootClass"
    :style="mergedStyle"
    v-bind="restAttrs"
  >
    <slot />
  </ol>
</template>
