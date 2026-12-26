<script setup lang="ts">
import { messageReplies } from "./message-replies.variants";

defineOptions({ name: "RaftMessageRepliesItemContent", inheritAttrs: false });

const attrs = useAttrs();
const contentClass = computed(() => messageReplies().content({ className: attrs.class as string }));
</script>

<template>
  <span
    v-bind="{ ...attrs, class: undefined }"
    :class="contentClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-replies-item-content'"
  >
    <slot />
  </span>
</template>
