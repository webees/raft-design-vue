<script setup lang="ts">
const portalEl = ref<HTMLElement | null>(null);
</script>

<template>
  <div
    class="relative grid min-h-80 w-full min-w-0 overflow-visible bg-layer-canvas"
  >
    <div
      aria-hidden="true"
      class="absolute inset-0 z-0"
      style="background-color: var(--layer-backdrop)"
    />
    <div
      ref="portalEl"
      class="relative z-10 flex min-h-0 w-full min-w-0 items-center justify-center p-6"
    />
    <slot :portal-el="portalEl" />
  </div>
</template>
