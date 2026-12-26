<script setup lang="ts">
import { messageTranslation } from "./message-translation.variants";

defineOptions({ name: "RaftMessageItemTranslationStatus", inheritAttrs: false });

const attrs = useAttrs();
const statusClass = computed(() =>
  messageTranslation().translationStatus({ className: attrs.class as string }),
);
</script>

<template>
  <div
    v-bind="{ ...attrs, class: undefined }"
    :class="statusClass"
    :data-slot="
      (attrs['data-slot'] as string | undefined) ?? 'message-item-translation-status'
    "
  >
    <slot />
  </div>
</template>
