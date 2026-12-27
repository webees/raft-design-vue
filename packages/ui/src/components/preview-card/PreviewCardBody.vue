<script setup lang="ts">
import { ref } from "vue";

import { ScrollArea } from "../scroll-area";
import { useOverflowFade } from "../../lib/use-overflow-fade";
import { messageCard } from "../message-embed/message-embed.variants";
import { providePreviewCardInItemBody } from "./preview-card-context";
import { previewCard } from "./preview-card.variants";

defineOptions({ name: "RaftPreviewCardBody", inheritAttrs: false });

const props = defineProps<{
  scrollClassName?: string;
}>();

const attrs = useAttrs();
const overflow = useOverflowFade();
providePreviewCardInItemBody(ref(true));
const bodyClass = () => messageCard().body({ class: attrs.class as string | undefined });
const scrollClass = () => previewCard().bodyScroll({ class: props.scrollClassName });
</script>

<template>
  <ScrollArea
    v-bind="{ ...attrs, class: undefined }"
    data-slot="preview-card-body"
    :fade="overflow.fade.value"
    overscroll="contain"
    :on-edge-change="overflow.onEdgeChange"
    :class="scrollClass()"
    :content-class="bodyClass()"
  >
    <slot />
  </ScrollArea>
</template>
