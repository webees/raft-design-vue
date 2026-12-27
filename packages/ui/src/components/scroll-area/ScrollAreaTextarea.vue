<script setup lang="ts">
import type { CSSProperties } from "vue";

import { cn } from "../../lib/cn";
import ScrollAreaGutters from "./ScrollAreaGutters.vue";
import type {
  ScrollAreaEdges,
  ScrollAreaOverscroll,
  ScrollAreaSize,
  ScrollAreaTrigger,
} from "./types";
import { useScrollAreaContainer } from "./use-scroll-area-container";

defineOptions({ name: "RaftScrollAreaTextarea", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    class?: string;
    hideDelay?: number;
    onEdgeChange?: (edges: ScrollAreaEdges) => void;
    onInput?: (event: Event) => void;
    overscroll?: ScrollAreaOverscroll;
    size?: ScrollAreaSize;
    trigger?: ScrollAreaTrigger;
    wrapperClass?: string;
    wrapperClassName?: string;
    wrapperStyle?: CSSProperties;
  }>(),
  {
    hideDelay: 600,
    overscroll: "none",
    size: "medium",
    trigger: "hover",
  },
);

const attrs = useAttrs();

const area = useScrollAreaContainer({
  fade: false,
  guttersPosition: "absolute",
  hideDelay: () => props.hideDelay,
  onEdgeChange: (edges) => props.onEdgeChange?.(edges),
  overscroll: () => props.overscroll,
  size: () => props.size,
  trigger: () => props.trigger,
});

const textarea = ref<HTMLTextAreaElement | null>(null);

const setFrame = (element: unknown) => {
  area.frameRef.value = (element as HTMLElement | null) ?? null;
};
const setTextarea = (element: unknown) => {
  textarea.value = (element as HTMLTextAreaElement | null) ?? null;
  area.containerRef.value = textarea.value;
  area.contentRef.value = textarea.value;
};

const frameClass = computed(() =>
  cn(
    area.blockClassName.value,
    "r-scroll-area--textarea",
    props.wrapperClassName ?? props.wrapperClass,
  ),
);

const frameStyle = computed(() => [props.wrapperStyle, area.blockStyle.value]);

const handleInput = (event: Event) => {
  area.measure();
  props.onInput?.(event);
};

onMounted(() => area.measure());
onUpdated(() => area.measure());
</script>

<template>
  <div :ref="setFrame" data-slot="scroll-area-textarea" :class="frameClass" :style="frameStyle">
    <textarea
      :ref="setTextarea"
      v-bind="attrs"
      :class="cn(area.scroller.value, 'r-scroll-area__textarea', props.class)"
      @input="handleInput"
    />
    <ScrollAreaGutters :binding="area.binding" />
  </div>
</template>
