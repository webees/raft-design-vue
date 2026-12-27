<script setup lang="ts">
import { DialogRoot } from "reka-ui";
import { OverlayLayer } from "../../lib/overlay-depth";
import { useOpenAfterMount } from "../../lib/use-open-after-mount";

defineOptions({ name: "RaftDialog", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    open?: boolean;
    defaultOpen?: boolean;
    modal?: boolean;
  }>(),
  { open: undefined, defaultOpen: false, modal: true },
);

const emit = defineEmits<{
  "update:open": [open: boolean];
}>();
const openProps = useOpenAfterMount(props, (open) => emit("update:open", open));
</script>

<template>
  <DialogRoot
    :open="openProps.open.value"
    :default-open="openProps.defaultOpen"
    :modal="modal"
    data-slot="dialog"
    @update:open="openProps.handleOpenChange"
  >
    <OverlayLayer kind="dialog" :modal="modal !== false">
      <slot />
    </OverlayLayer>
  </DialogRoot>
</template>
