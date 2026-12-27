<script setup lang="ts">
import { messageReplies } from "./message-replies.variants";

defineOptions({ name: "RaftMessageRepliesItemSender", inheritAttrs: false });

const attrs = useAttrs();
const senderClass = computed(() => messageReplies().sender({ className: attrs.class as string }));
</script>

<template>
  <span
    v-bind="{ ...attrs, class: undefined }"
    :class="senderClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-replies-item-sender'"
  >
    <slot />
  </span>
</template>
