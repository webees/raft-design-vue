<script setup lang="ts">
import { messageTranslation } from "./message-translation.variants";

defineOptions({ name: "RaftMessageItemTranslationAction", inheritAttrs: false });

const attrs = useAttrs();
const actionClass = computed(() =>
  messageTranslation().translationAction({ className: attrs.class as string }),
);
const buttonType = computed<"button" | "submit" | "reset">(
  () => (attrs.type as "button" | "submit" | "reset" | undefined) ?? "button",
);
</script>

<template>
  <button
    v-bind="{ ...attrs, class: undefined }"
    :type="buttonType"
    :class="actionClass"
    :data-slot="
      (attrs['data-slot'] as string | undefined) ?? 'message-item-translation-action'
    "
  >
    <slot />
  </button>
</template>
