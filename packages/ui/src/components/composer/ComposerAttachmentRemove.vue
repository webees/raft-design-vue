<script setup lang="ts">
import { composerAttachment } from "./composer-attachment.recipe";

defineOptions({ name: "RaftComposerAttachmentRemove", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const classes = computed(() =>
  composerAttachment().attachmentRemove({
    class: props.class,
  }),
);
</script>

<template>
  <button
    data-slot="composer-attachment-remove"
    type="button"
    v-bind="attrs"
    :class="classes"
  >
    <slot />
  </button>
</template>
