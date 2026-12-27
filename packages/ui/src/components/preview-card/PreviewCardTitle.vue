<script setup lang="ts">
import { Primitive } from "reka-ui";
import { computed } from "vue";

import { messageCard } from "../message-embed/message-embed.variants";
import { usePreviewCardInItemBody } from "./preview-card-context";
import { previewCard } from "./preview-card.variants";

defineOptions({ name: "RaftPreviewCardTitle", inheritAttrs: false });

defineProps<{ as?: string; asChild?: boolean }>();
const attrs = useAttrs();
const inBody = usePreviewCardInItemBody();
const classes = computed(() =>
  (inBody?.value ? messageCard().title : previewCard().title)({
    class: attrs.class as string | undefined,
  }),
);
</script>

<template>
  <Primitive
    :as="as ?? 'p'"
    :as-child="asChild"
    v-bind="{ ...attrs, class: undefined }"
    data-slot="preview-card-title"
    :class="classes"
  >
    <slot />
  </Primitive>
</template>
