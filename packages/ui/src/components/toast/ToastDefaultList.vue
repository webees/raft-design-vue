<script setup lang="ts">
import { useToastManager, type ToastData, type ToastObject } from "./toast";
import ToastDefaultItem from "./ToastDefaultItem.vue";

defineOptions({ name: "RaftToastDefaultList", inheritAttrs: false });

const manager = useToastManager<ToastData>();
const toasts = computed(() => manager.toasts.value as ToastObject<ToastData>[]);
</script>

<template>
  <ToastDefaultItem v-for="toast in toasts" :key="toast.id" :toast="toast" />
</template>
