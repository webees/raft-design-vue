<script setup lang="ts">
import { AlertDialogContent, AlertDialogOverlay } from "reka-ui";
import type { OverlayContentProps } from "../../lib/overlay-content-props";
import { AlertDialogPortal } from "./AlertDialogPortal";
import { alertDialog } from "./alert-dialog.variants";
import { useOverlayNested } from "../../lib/overlay-depth";
import { provideDialogSheetReset } from "../dialog/dialog-sheet-context";
import { createPropFocusHandlers } from "../../lib/focus-target";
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
