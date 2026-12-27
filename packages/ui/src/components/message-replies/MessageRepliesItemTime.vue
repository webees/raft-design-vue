<script setup lang="ts">
import { messageReplies } from "./message-replies.variants";

defineOptions({ name: "RaftMessageRepliesItemTime", inheritAttrs: false });

const attrs = useAttrs();
const timeClass = computed(() => messageReplies().time({ className: attrs.class as string }));
</script>

<template>
  <time
    v-bind="{ ...attrs, class: undefined }"
    :class="timeClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-replies-item-time'"
  >
    <slot />
  </time>
</template>
