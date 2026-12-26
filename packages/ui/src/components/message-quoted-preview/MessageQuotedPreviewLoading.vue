<script setup lang="ts">
import { MessageEmbed } from "../message-embed";
import { messageQuotedPreview } from "./message-quoted-preview.variants";
import { omitAttrs } from "../../lib/attrs";

defineOptions({ name: "RaftMessageQuotedPreviewLoading", inheritAttrs: false });
const attrs = useAttrs();
const rootClass = computed(() =>
  messageQuotedPreview().loading({ className: attrs.class as string | undefined }),
);
const rootAttrs = computed(() => omitAttrs(attrs, "class", "data-frame"));
const frame = computed(() => (attrs["data-frame"] as string | undefined) ?? "bar");
</script>

<template>
  <MessageEmbed v-bind="rootAttrs" :data-frame="frame" :class="rootClass">
    <slot />
  </MessageEmbed>
</template>
