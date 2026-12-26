<script setup lang="ts">
import type { ClassValue } from "vue";
import { cn } from "../../lib/cn";
import ScrollArea from "../scroll-area/ScrollArea.vue";
import type {
  ScrollAreaOrientation,
  ScrollAreaOverscroll,
  ScrollAreaSize,
  ScrollAreaTrigger,
} from "../scroll-area/types";
import { files } from "./files.variants";

defineOptions({ name: "RaftFilesViewport", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    as?: string;
    fade?: boolean;
    hideDelay?: number;
    orientation?: ScrollAreaOrientation;
    overscroll?: ScrollAreaOverscroll;
    size?: ScrollAreaSize;
    tabIndex?: number;
    trigger?: ScrollAreaTrigger;
  }>(),
  {
    as: "div",
    fade: false,
    hideDelay: 600,
    orientation: "vertical",
    overscroll: "contain",
    size: "medium",
    trigger: "hover",
  },
);

const attrs = useAttrs();
const rootClass = computed(() =>
  files().viewport({ className: cn(attrs.class as ClassValue | undefined) }),
);
const viewport = ref<InstanceType<typeof ScrollArea> | null>(null);
const rootElement = () => viewport.value?.$el as HTMLElement | undefined;

defineExpose({
  get element() {
    return rootElement();
  },
  get el() {
    return rootElement();
  },
  scrollToElement: (...args: Parameters<InstanceType<typeof ScrollArea>["scrollToElement"]>) =>
    viewport.value?.scrollToElement(...args),
  scrollable: () => viewport.value?.scrollable(),
  measure: () => viewport.value?.measure(),
});
</script>

<template>
  <ScrollArea
    data-slot="files-viewport"
    v-bind="{ ...attrs, class: undefined }"
    ref="viewport"
    :as="props.as"
    :class="rootClass"
    :fade="props.fade"
    :hide-delay="props.hideDelay"
    :orientation="props.orientation"
    :overscroll="props.overscroll"
    :size="props.size"
    :tab-index="props.tabIndex"
    :trigger="props.trigger"
  >
    <slot />
  </ScrollArea>
</template>
