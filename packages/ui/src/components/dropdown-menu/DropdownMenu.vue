<script setup lang="ts">
import { DropdownMenuRoot } from "reka-ui";
import type { DisclosureProps } from "../../lib/disclosure-props";
import { DISCLOSURE_DEFAULTS, useDisclosureRoot } from "../../lib/use-disclosure-state";

defineOptions({ name: "RaftDropdownMenu", inheritAttrs: false });

const props = withDefaults(defineProps<DisclosureProps & { modal?: boolean }>(), {
  ...DISCLOSURE_DEFAULTS,
  modal: true,
});

const emit = defineEmits<{ "update:open": [value: boolean] }>();
const { open: currentOpen, update: updateOpen } = useDisclosureRoot(props, emit);
</script>

<template>
  <DropdownMenuRoot
    v-bind="$attrs"
    data-slot="dropdown-menu"
    :default-open="defaultOpen"
    :open="currentOpen"
    :modal="modal"
    @update:open="updateOpen"
  >
    <slot />
  </DropdownMenuRoot>
</template>
