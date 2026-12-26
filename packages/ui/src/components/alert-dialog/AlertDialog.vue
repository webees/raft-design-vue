<script setup lang="ts">
import { AlertDialogRoot } from "reka-ui";
import { OverlayLayer } from "../../lib/overlay-depth";
import { useOpenAfterMount } from "../../lib/use-open-after-mount";

defineOptions({ name: "RaftAlertDialog", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ open?: boolean; defaultOpen?: boolean; modal?: boolean }>(),
  {
    open: undefined,
    defaultOpen: false,
    modal: true,
  },
);

const emit = defineEmits<{ "update:open": [open: boolean] }>();
const openProps = useOpenAfterMount(props, (open) => emit("update:open", open));
</script>

<template>
  <AlertDialogRoot
    :open="openProps.open.value"
    :default-open="openProps.defaultOpen"
    :modal="modal"
    v-bind="$attrs"
    data-slot="alert-dialog"
    @update:open="openProps.handleOpenChange"
  >
    <OverlayLayer kind="dialog" :modal="modal !== false">
      <slot />
    </OverlayLayer>
  </AlertDialogRoot>
</template>
