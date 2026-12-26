<script setup lang="ts">
import { composerAttachment } from "./composer-attachment.recipe";

defineOptions({ name: "RaftComposerAttachmentUploadProgressBar", inheritAttrs: false });

const props = defineProps<{ class?: string; value: number }>();
const attrs = useAttrs();
const progress = computed(() => Math.max(4, Math.min(props.value, 100)));
const classes = computed(() =>
  composerAttachment().attachmentUploadProgressBar({
    class: props.class,
  }),
);
const indicatorClasses = computed(() =>
  composerAttachment().attachmentUploadProgressBarIndicator(),
);
</script>

<template>
  <span
    aria-hidden="true"
    data-slot="composer-attachment-upload-progress-bar"
    v-bind="attrs"
    :class="classes"
  >
    <span
      :class="indicatorClasses"
      data-slot="composer-attachment-upload-progress-bar-indicator"
      :style="{ width: `${progress}%` }"
    />
  </span>
</template>
