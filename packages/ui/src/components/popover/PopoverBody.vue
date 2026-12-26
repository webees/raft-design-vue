<script setup lang="ts">
import { ScrollArea } from "../scroll-area";
import { useOverflowFade } from "../../lib/use-overflow-fade";
import { messageCard } from "../message-embed/message-embed.variants";
import { usePopoverSize } from "./popover-context";
import { popover } from "./popover.variants";

defineOptions({ name: "RaftPopoverBody", inheritAttrs: false });

const props = defineProps<{
  scrollClassName?: string;
}>();

const attrs = useAttrs();
const size = usePopoverSize();
const overflow = useOverflowFade();
const classes = () =>
  (size.size() === "item" ? messageCard().body : popover().body)({
    class: attrs.class as string | undefined,
  });
const scrollClasses = () =>
  popover({ size: size.size() }).bodyScroll({ class: props.scrollClassName });
</script>

<template>
  <ScrollArea
    data-slot="popover-body"
    :fade="overflow.fade.value"
    overscroll="contain"
    :on-edge-change="overflow.onEdgeChange"
    v-bind="{ ...attrs, class: undefined }"
    :class="scrollClasses()"
    :content-class="classes()"
  >
    <slot />
  </ScrollArea>
</template>
