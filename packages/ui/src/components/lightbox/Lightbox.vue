<script setup lang="ts">
import { DialogRoot } from "reka-ui";

import { OverlayLayer } from "../../lib/overlay-depth";
import { usePortalWindowRef } from "../../lib/portal-container";
import { useControlledState, useIsControlled } from "../../lib/use-controlled-state";
import {
  createLightboxDepth,
  provideLightboxModal,
  provideLightboxOpen,
  type LightboxModal,
} from "./lightbox-context";

defineOptions({ name: "RaftLightbox", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    closeOnModW?: boolean;
    defaultOpen?: boolean;
    modal?: LightboxModal;
    open?: boolean;
  }>(),
  {
    closeOnModW: true,
    defaultOpen: undefined,
    modal: true,
    open: undefined,
  },
);

const emit = defineEmits<{ "update:open": [open: boolean] }>();

const isOpen = useControlledState(
  "open",
  () => props.open,
  props.defaultOpen ?? false,
  (value) => emit("update:open", value),
);
const modal = computed(() => props.modal);
const controlled = useIsControlled("open");
const openProps = computed(() => (controlled.value ? { open: props.open === true } : {}));
const portalWindow = usePortalWindowRef();
const eventWindow = computed(
  () => portalWindow.value ?? (typeof window === "undefined" ? undefined : window),
);
let keyWindow: Window | undefined;

provideLightboxModal(modal);
provideLightboxOpen(isOpen);
const depth = createLightboxDepth();

function handleOpenChange(value: boolean) {
  isOpen.value = value;
}

function onKeydown(event: KeyboardEvent) {
  if (!isOpen.value || !props.closeOnModW) return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "w") {
    event.preventDefault();
    event.stopPropagation();
    handleOpenChange(false);
  }
}
function detachKeydown() {
  keyWindow?.removeEventListener("keydown", onKeydown, true);
  keyWindow = undefined;
}

watch(
  [isOpen, eventWindow],
  ([open, view]) => {
    detachKeydown();
    if (!open || !view) return;
    keyWindow = view;
    view.addEventListener("keydown", onKeydown, true);
  },
  { immediate: true },
);

onBeforeUnmount(detachKeydown);

defineExpose({
  depth,
  close: () => handleOpenChange(false),
});
</script>

<template>
  <DialogRoot
    v-bind="{ ...$attrs, ...openProps }"
    :default-open="props.defaultOpen"
    :modal="modal !== false"
    @update:open="handleOpenChange"
  >
    <OverlayLayer kind="dialog" :modal="true">
      <slot />
    </OverlayLayer>
  </DialogRoot>
</template>
