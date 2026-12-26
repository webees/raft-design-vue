<script setup lang="ts">
import { messageTranslation } from "./message-translation.variants";

defineOptions({ name: "RaftMessageItemTranslationFailedStatus", inheritAttrs: false });

const attrs = useAttrs();
const failedClass = computed(() =>
  messageTranslation().translationFailedStatus({ className: attrs.class as string }),
);
</script>

<template>
  <div
    v-bind="{ ...attrs, class: undefined }"
    :class="failedClass"
    :data-slot="
      (attrs['data-slot'] as string | undefined) ?? 'message-item-translation-status'
    "
  >
    <slot />
  </div>
</template>
