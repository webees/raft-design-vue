<script setup lang="ts">
import { HoverCardRoot } from "reka-ui";
import type { DisclosureProps } from "../../lib/disclosure-props";
import { DISCLOSURE_DEFAULTS, useDisclosureRoot } from "../../lib/use-disclosure-state";

defineOptions({ name: "RaftPreviewCard", inheritAttrs: false });

const props = withDefaults(
  defineProps<DisclosureProps & { openDelay?: number; closeDelay?: number }>(),
  {
    ...DISCLOSURE_DEFAULTS,
    openDelay: 80,
    closeDelay: 40,
  },
);
const emit = defineEmits<{ "update:open": [value: boolean] }>();
const { open: currentOpen, update } = useDisclosureRoot(props, emit);
</script>

<template>
  <HoverCardRoot
    v-bind="$attrs"
    :open="currentOpen"
    :default-open="defaultOpen"
    :open-delay="openDelay"
    :close-delay="closeDelay"
    @update:open="update"
  >
    <slot />
  </HoverCardRoot>
</template>
