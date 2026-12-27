<script setup lang="ts">
import { messageEmbed } from "../message-embed/message-embed.variants";
import { messageReplies } from "./message-replies.variants";

defineOptions({ name: "RaftMessageReplies", inheritAttrs: false });

const attrs = useAttrs();
const rootClass = computed(() => {
  const { root } = messageReplies();
  const { root: embedRoot } = messageEmbed({ size: "content" });
  return embedRoot({ className: root({ className: attrs.class as string }) });
});
const buttonType = computed<"button" | "submit" | "reset">(
  () => (attrs.type as "button" | "submit" | "reset" | undefined) ?? "button",
);
</script>

<template>
  <button
    v-bind="{ ...attrs, class: undefined }"
    :type="buttonType"
    :class="rootClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-embed'"
  >
    <slot />
  </button>
</template>
