<script setup lang="ts">
import { computed, onScopeDispose, ref, watch } from "vue";
import { TooltipRoot } from "reka-ui";
import { isNode } from "../../lib/owner-window";
import { providePopupAnchorClose } from "../../lib/popup-anchor-dismiss";
import { provideTooltipRootControls } from "./tooltip-context";

defineOptions({ name: "RaftTooltip", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    defaultOpen?: boolean;
    open?: boolean;
    /** Keeps the trigger mounted but suppresses the tooltip. */
    disabled?: boolean;
    delayDuration?: number;
    disableHoverableContent?: boolean;
    onOpenChange?: (open: boolean) => void;
  }>(),
  {
    defaultOpen: false,
    open: undefined,
    disabled: false,
    delayDuration: undefined,
    disableHoverableContent: undefined,
    onOpenChange: undefined,
  },
);

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const controlled = computed(() => props.open !== undefined);
const internalOpen = ref(props.defaultOpen);
const currentOpen = computed(() => props.open ?? internalOpen.value);
const touchOpen = ref(false);
const triggers = new Set<Element>();
let allowTouchClose = false;
let noClickCloseCount = 0;
const noClickClose = ref(false);
let stopDocumentListeners = () => {};

function commit(next: boolean) {
  if (!controlled.value) internalOpen.value = next;
  emit("update:open", next);
  props.onOpenChange?.(next);
}

function requestOpen() {
  if (props.disabled || currentOpen.value) return;
  touchOpen.value = true;
  commit(true);
}

function requestClose() {
  touchOpen.value = false;
  commit(false);
}

function permitClose() {
  allowTouchClose = true;
  queueMicrotask(() => {
    allowTouchClose = false;
  });
}

function handleRootUpdate(next: boolean) {
  if (next === currentOpen.value) return;
  if (!next && touchOpen.value && !allowTouchClose) return;
  if (!next) touchOpen.value = false;
  commit(next);
}

function registerTrigger(element: Element) {
  triggers.add(element);
  return () => triggers.delete(element);
}

function setNoClickClose(disabled: boolean) {
  noClickCloseCount = Math.max(0, noClickCloseCount + (disabled ? 1 : -1));
  noClickClose.value = noClickCloseCount > 0;
}

watch(touchOpen, (open) => {
  stopDocumentListeners();
  stopDocumentListeners = () => {};
  if (!open) return;
  const docs = new Set<Document>();
  for (const trigger of triggers) docs.add(trigger.ownerDocument);
  if (docs.size === 0 && typeof document !== "undefined") docs.add(document);
  if (docs.size === 0) return;
  const onPointerDown = (event: PointerEvent) => {
    const target = event.target;
    if (
      isNode(target) &&
      [...triggers].some(
        (trigger) => trigger.ownerDocument === target.ownerDocument && trigger.contains(target),
      )
    ) {
      return;
    }
    requestClose();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") requestClose();
  };
  for (const doc of docs) {
    doc.addEventListener("pointerdown", onPointerDown, true);
    doc.addEventListener("keydown", onKeyDown, true);
  }
  stopDocumentListeners = () => {
    for (const doc of docs) {
      doc.removeEventListener("pointerdown", onPointerDown, true);
      doc.removeEventListener("keydown", onKeyDown, true);
    }
  };
});

watch(
  () => props.open,
  (open) => {
    if (open === false) touchOpen.value = false;
  },
);

onScopeDispose(() => stopDocumentListeners());
providePopupAnchorClose(requestClose);

provideTooltipRootControls({
  isOpen: () => currentOpen.value,
  isDisabled: () => props.disabled,
  open: requestOpen,
  close: requestClose,
  permitClose,
  setNoClickClose,
  registerTrigger,
});
</script>

<template>
  <TooltipRoot
    v-bind="$attrs"
    :disabled="disabled"
    :open="currentOpen"
    :delay-duration="delayDuration"
    :disable-hoverable-content="disableHoverableContent"
    :disable-closing-trigger="noClickClose || undefined"
    @update:open="handleRootUpdate"
  >
    <slot />
  </TooltipRoot>
</template>
