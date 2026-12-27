<script setup lang="ts">
import { useToastManager } from "reka-ui";

const { toasts } = useToastManager();
const announcements = computed(() =>
  toasts.value
    .filter((item) => item.open && (item.title || item.description))
    .map((item) => ({
      key: `${item.id}:${item.updateKey}`,
      role: item.type === "foreground" ? ("alert" as const) : ("status" as const),
      live: item.type === "foreground" ? ("assertive" as const) : ("polite" as const),
      text: [item.title, item.description].filter(Boolean).join(". "),
    })),
);
</script>

<template>
  <div
    v-for="announcement in announcements"
    :key="announcement.key"
    :role="announcement.role"
    :aria-live="announcement.live"
    aria-atomic="true"
    class="sr-only"
    data-slot="toast-live-region"
  >
    {{ announcement.text }}
  </div>
</template>
