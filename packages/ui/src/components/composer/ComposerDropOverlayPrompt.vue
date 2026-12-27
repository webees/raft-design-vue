<script setup lang="ts">
import { FileText, Image as ImageIcon, Upload } from "lucide-vue-next";

import {
  ComposerDropOverlayIcon,
  ComposerDropOverlayIconCluster,
  ComposerDropOverlayLabel,
} from "./composer-drop-overlay-parts";
import { composerDropOverlay } from "./composer-drop-overlay.recipe";

defineOptions({ name: "RaftComposerDropOverlayPrompt", inheritAttrs: false });

const attrs = useAttrs();
const classes = computed(() =>
  composerDropOverlay().dropOverlayLabel({
    class: attrs.class as string | undefined,
  }),
);
</script>

<template>
  <ComposerDropOverlayLabel
    v-bind="{ ...attrs, class: undefined }"
    :class="classes"
  >
    <ComposerDropOverlayIconCluster aria-hidden="true">
      <ComposerDropOverlayIcon class="absolute -translate-x-6 translate-y-1 -rotate-12">
        <FileText class="text-foreground-muted" />
      </ComposerDropOverlayIcon>
      <ComposerDropOverlayIcon class="absolute z-raised">
        <Upload class="text-foreground-muted" />
      </ComposerDropOverlayIcon>
      <ComposerDropOverlayIcon
        class="absolute z-raised translate-x-7 translate-y-1 rotate-12"
      >
        <ImageIcon class="text-foreground-muted" />
      </ComposerDropOverlayIcon>
    </ComposerDropOverlayIconCluster>
    <span><slot /></span>
  </ComposerDropOverlayLabel>
</template>
