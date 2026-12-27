<script setup lang="ts">
import MessageEmbedFooter from "../message-embed/MessageEmbedFooter.vue";
import { useForwardedBundleFold } from "./message-forwarded-bundle-fold";

defineOptions({ name: "RaftMessageForwardedBundleFooter", inheritAttrs: false });

const attrs = useAttrs();
const fold = useForwardedBundleFold();
const visible = computed(() => !fold?.auto || fold.foldable);
</script>

<template>
  <MessageEmbedFooter
    v-if="visible"
    v-bind="attrs"
  >
    <slot />
  </MessageEmbedFooter>
</template>
