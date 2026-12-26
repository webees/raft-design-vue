<script setup lang="ts">
import { messageTranslation } from "./message-translation.variants";

defineOptions({ name: "RaftMessageItemTranslationRetryAction", inheritAttrs: false });

const attrs = useAttrs();
const retryClass = computed(() =>
  messageTranslation().translationRetryAction({ className: attrs.class as string }),
);
const buttonType = computed<"button" | "submit" | "reset">(
  () => (attrs.type as "button" | "submit" | "reset" | undefined) ?? "button",
);
</script>

<template>
  <button
    v-bind="{ ...attrs, class: undefined }"
    :type="buttonType"
    :class="retryClass"
    :data-slot="
      (attrs['data-slot'] as string | undefined) ?? 'message-item-translation-retry-action'
    "
  >
    <slot />
  </button>
</template>
