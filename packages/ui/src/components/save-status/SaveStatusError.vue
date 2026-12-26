<script setup lang="ts">
import { saveStatus } from "./save-status.variants";

defineOptions({ name: "RaftSaveStatusError", inheritAttrs: false });

withDefaults(
  defineProps<{
    role?: string;
  }>(),
  {
    role: "alert",
  },
);

const attrs = useAttrs();
const errorClass = computed(() => saveStatus().error({ className: attrs.class as string }));
</script>

<template>
  <span
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string) ?? 'save-status-error'"
    :role="role"
    :class="errorClass"
  >
    <slot />
  </span>
</template>
