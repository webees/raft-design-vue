<script setup lang="ts">
import {
  ToastBody,
  ToastContent,
  ToastDescription,
  ToastRoot,
  ToastTitle,
  toast,
  useToastManager,
} from "../../src";

const { toasts } = useToastManager();

onMounted(() => {
  toast.add({
    id: "copy-links",
    type: "info",
    title: "3 links copied.",
    data: { hasIcon: false },
  });
});
</script>

<template>
  <ToastRoot
    v-for="item in toasts"
    :key="item.id"
    :toast="item"
    layout="stacked"
  >
    <ToastContent>
      <ToastBody>
        <ToastTitle />
        <ToastDescription v-if="item.description" />
      </ToastBody>
    </ToastContent>
  </ToastRoot>
</template>
