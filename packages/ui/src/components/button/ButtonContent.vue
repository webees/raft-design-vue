<script setup lang="ts">
import { Spinner } from "../spinner";

defineOptions({ name: "RaftButtonContent", inheritAttrs: false });

defineProps<{
  loading: boolean;
  loadingLabel: string;
  loadingClass: string;
  contentClass: string;
}>();
</script>

<template>
  <span v-if="loading" data-slot="button-loading-indicator" :class="loadingClass">
    <Spinner :aria-label="loadingLabel" />
  </span>
  <span
    data-slot="button-content"
    :data-loading="loading ? 'true' : undefined"
    :class="contentClass"
  >
    <slot />
  </span>
</template>
