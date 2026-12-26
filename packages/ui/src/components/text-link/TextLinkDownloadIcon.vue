<script setup lang="ts">
import { Download } from "lucide-vue-next";

import TextLinkIcon from "./TextLinkIcon.vue";

defineOptions({ name: "RaftTextLinkDownloadIcon", inheritAttrs: false });
defineProps<{ label?: string }>();
</script>

<template>
  <TextLinkIcon
    v-bind="$attrs"
    :icon="Download"
    dataSlot="text-link-download-icon"
    :label="label"
  />
</template>
