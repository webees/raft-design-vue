<script setup lang="ts">
import { AlertDialogContent, AlertDialogOverlay } from "reka-ui";
import type { OverlayContentProps } from "../../lib/overlay-content-props";
import { AlertDialogPortal } from "./AlertDialogPortal";
import { alertDialog } from "./alert-dialog.variants";
import { useOverlayNested } from "../../lib/overlay-depth";
import { provideDialogSheetReset } from "../dialog/dialog-sheet-context";
import { createPropFocusHandlers } from "../../lib/focus-target";
import { isHTMLElement, ownerWindow } from "../../lib/owner-window";
import {
  mergeClassNames,
  overlayAttributes,
  overlaySettings,
  portalAttributes,
  portalClassNames,
  resolvePortalTarget,
  type OverlayConfig,
  type PortalConfig,
} from "../../lib/overlay-config";

defineOptions({ name: "RaftAlertDialogContent", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    {
      nested?: boolean;
      overlay?: OverlayConfig;
      overlayClass?: string;
      portalProps?: PortalConfig;
      onPointerDownOutside?: (event: Event) => void;
      onInteractOutside?: (event: Event) => void;
    } & OverlayContentProps
  >(),
  {
    nested: false,
    overlay: true,
    portal: true,
    forceMount: false,
    asChild: false,
    initialFocus: undefined,
    finalFocus: undefined,
  },
);

const attrs = useAttrs();
const nested = useOverlayNested(() => props.nested);
provideDialogSheetReset();
const focusHandlers = createPropFocusHandlers(props);
const contentId = useId();
let stateObserver: MutationObserver | null = null;
let lastOpen = false;
let previousFocus =
  typeof document !== "undefined" && isHTMLElement(document.activeElement)
    ? document.activeElement
    : null;

const applyConfiguredInitialFocus = (element: HTMLElement) => {
  if (props.initialFocus === undefined) return;
  const win = ownerWindow(element);
  win.setTimeout(() => {
    if (!element.isConnected || element.dataset.state !== "open") return;
    const event = new win.Event("openautofocus", { cancelable: true });
    focusHandlers.onOpenAutoFocus(event);
    if (props.initialFocus !== false) return;
    const doc = element.ownerDocument;
    if (
      previousFocus?.isConnected &&
      previousFocus !== doc.body &&
      previousFocus !== doc.documentElement
    ) {
      previousFocus.focus({ preventScroll: true });
      if (doc.activeElement === previousFocus) return;
    }
    const active = doc.activeElement;
    if (isHTMLElement(active) && element.contains(active)) active.blur();
  }, 0);
};

onMounted(async () => {
  await nextTick();
  const target = portalTo.value;
  const root = isHTMLElement(target)
    ? target
    : typeof target === "string"
      ? document.querySelector(target)
      : document;
  const scope = isHTMLElement(root) ? root : document;
  const element = scope.querySelector<HTMLElement>(`[data-raft-alert-dialog-id="${contentId}"]`);
  if (!isHTMLElement(element)) return;
  const syncOpenState = () => {
    const open = element.dataset.state === "open";
    if (open && !lastOpen) {
      const active = element.ownerDocument.activeElement;
      if (isHTMLElement(active) && !element.contains(active)) previousFocus = active;
      applyConfiguredInitialFocus(element);
    }
    lastOpen = open;
  };
  const Observer = ownerWindow(element).MutationObserver;
  stateObserver = new Observer(syncOpenState);
  stateObserver.observe(element, {
    attributes: true,
    attributeFilter: ["data-state"],
  });
  syncOpenState();
});
onBeforeUnmount(() => stateObserver?.disconnect());
const contentClass = computed(() => alertDialog().content({ className: attrs.class as string }));
const showOverlay = computed(() => props.overlay !== false);
const overlayClass = computed(() =>
  alertDialog({ nested: nested.value }).overlay({
    className: mergeClassNames(
      overlaySettings(props.overlay)?.className,
      overlaySettings(props.overlay)?.class,
      props.overlayClass,
    ),
  }),
);
const overlayAttrs = computed(() => overlayAttributes(props.overlay));
const portalTo = computed(() => resolvePortalTarget(props.to, props.portalProps, "body"));
const portalDisabled = computed(() => !props.portal || props.portalProps?.disabled === true);
const portalAttrs = computed(() => portalAttributes(props.portalProps));
const portalClass = computed(() => portalClassNames(props.portalProps));
</script>

<template>
  <AlertDialogPortal v-bind="portalAttrs" :to="portalTo" :disabled="portalDisabled" :class="portalClass">
    <AlertDialogOverlay
      v-if="showOverlay"
      v-bind="overlayAttrs"
      :class="overlayClass"
      :data-nested="nested ? '' : undefined"
      :data-slot="(overlayAttrs['data-slot'] as string) ?? 'alert-dialog-overlay'"
      data-raft-ui-overlay=""
    />
    <AlertDialogContent
      v-bind="{ ...attrs, class: undefined }"
      :class="contentClass"
      :data-raft-alert-dialog-id="contentId"
      :force-mount="forceMount"
      :as-child="asChild"
      role="alertdialog"
      :data-slot="(attrs['data-slot'] as string | undefined) ?? 'alert-dialog-content'"
      @open-auto-focus="focusHandlers.onOpenAutoFocus"
      @close-auto-focus="focusHandlers.onCloseAutoFocus"
      @escape-key-down="onEscapeKeyDown"
      @pointer-down-outside="onPointerDownOutside"
      @interact-outside="onInteractOutside"
    >
      <slot />
    </AlertDialogContent>
  </AlertDialogPortal>
</template>
