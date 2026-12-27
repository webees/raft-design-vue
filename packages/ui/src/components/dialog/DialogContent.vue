<script setup lang="ts">
import type { StyleValue } from "vue";
import { DialogContent, DialogOverlay, injectDialogRootContext } from "reka-ui";
import type { OverlayContentProps } from "../../lib/overlay-content-props";
import type { SoftKeyboardViewport } from "../../lib/use-soft-keyboard";
import { useStackedOnKind } from "../../lib/overlay-depth";
import { usePresenceStyle } from "../../lib/presence-style";
import { DialogPortal } from "./DialogPortal";
import { dialog, type DialogVariants } from "./dialog.variants";
import { provideDialogContext } from "./dialog-context";
import { dialogSheetSurfaceKey, provideDialogSheetReset } from "./dialog-sheet-context";
import { providePopupSheet } from "../../lib/popup-boundary";
import { createPropFocusHandlers } from "../../lib/focus-target";
import { isElement } from "../../lib/owner-window";
import DialogSoftKeyboardWatch from "./dialog-soft-keyboard-watch";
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

defineOptions({ name: "RaftDialogContent", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    {
      size?: NonNullable<DialogVariants["size"]>;
      placement?: NonNullable<DialogVariants["placement"]>;
      bar?: boolean;
      layer?: 0 | 1;
      lifted?: boolean;
      nested?: boolean;
      /** `false` hides the scrim; an object styles it (upstream's `overlay`). */
      overlay?: OverlayConfig;
      /** Extra classes for the scrim, after the frame's own. */
      overlayClass?: string;
      /** Props for the portal element, as upstream's `portalProps`. */
      portalProps?: PortalConfig;
      /** Put a cover over the scrim so a tap above a sheet doesn't dismiss. */
      overlayCover?: boolean;
      onPointerDownOutside?: (event: Event) => void;
      onInteractOutside?: (event: Event) => void;
    } & OverlayContentProps
  >(),
  {
    size: "md",
    placement: "center",
    bar: false,
    layer: 0,
    lifted: false,
    nested: false,
    overlay: true,
    overlayCover: false,
    portal: true,
    forceMount: false,
    asChild: false,
    initialFocus: undefined,
    finalFocus: undefined,
  },
);

const attrs = useAttrs();
const stackedOn = useStackedOnKind();
const nested = computed(() => props.nested || stackedOn.value !== null);
const sizeRef = toRef(props, "size");
const barRef = toRef(props, "bar");
provideDialogContext(
  () => sizeRef.value,
  () => barRef.value,
);

const inheritedSheetSurface = inject(dialogSheetSurfaceKey, null);
// Nested content inside a sheet (or a dialog) is not the phone sheet itself.
provideDialogSheetReset();
providePopupSheet(undefined);
const sheetSurface = computed(() => inheritedSheetSurface?.value ?? false);
const lifted = computed(() => props.layer === 1 || props.lifted);
const keyboard = ref<SoftKeyboardViewport | null>(null);
// A phone sheet has its own keyboard box: only a centred card lifts.
const raised = computed(() => !sheetSurface.value && keyboard.value !== null);

const contentEl = ref<Element | null>(null);
const overlayEl = ref<Element | null>(null);
const dialogRoot = injectDialogRootContext(null);
const focusHandlers = createPropFocusHandlers(props);
const overlayObject = computed(() => overlaySettings(props.overlay));
const effectiveLayer = computed(() => overlayObject.value?.layer ?? props.layer);
usePresenceStyle(() => sheetSurface.value && (dialogRoot?.open.value ?? false), contentEl);
usePresenceStyle(() => sheetSurface.value && (dialogRoot?.open.value ?? false), overlayEl);

const styles = computed(() =>
  dialog({
    size: props.size,
    placement: props.placement,
    bar: props.bar,
    layer: effectiveLayer.value,
    lifted: lifted.value,
    nested: nested.value,
    keyboard: raised.value,
  }),
);
const contentClass = computed(() => styles.value.content({ className: attrs.class as string }));
const showOverlay = computed(() => props.overlay !== false);
const overlayClass = computed(() =>
  styles.value.overlay({
    className: mergeClassNames(
      overlayObject.value?.className,
      overlayObject.value?.class,
      props.overlayClass,
    ),
  }),
);
const overlayAttrs = computed(() => overlayAttributes(props.overlay, ["layer"]));
const portalClassName = computed(() => portalClassNames(props.portalProps));
const portalClass = computed(() =>
  lifted.value ? styles.value.portal({ className: portalClassName.value }) : portalClassName.value,
);
const portalTo = computed(() => resolvePortalTarget(props.to, props.portalProps));
const portalAttrs = computed(() => portalAttributes(props.portalProps));
const contentStyle = computed<StyleValue>(() => [
  attrs.style as StyleValue,
  raised.value && keyboard.value
    ? {
        "--dialog-visible-top": `${keyboard.value.top}px`,
        "--dialog-visible-height": `${keyboard.value.height}px`,
      }
    : undefined,
]);

function handlePointerDownOutside(event: Event) {
  props.onPointerDownOutside?.(event);
  if (
    props.overlayCover &&
    isElement(event.target) &&
    event.target.closest("[data-slot=dialog-overlay]")
  ) {
    event.preventDefault();
  }
}

/** Renders the surface in place, for the `portal: false` path. */
const InPlace = defineComponent({
  name: "RaftDialogInPlace",
  inheritAttrs: false,
  setup:
    (_, { slots }) =>
    () =>
      slots.default?.(),
});

/** Upstream puts the portal classes on the portalled element. */
const PortalFrame = defineComponent({
  name: "RaftDialogPortalFrame",
  props: {
    active: Boolean,
    frameClass: { type: [String, Array, Object], default: undefined },
    dataLayer: { type: [String, Number], default: undefined },
  },
  setup:
    (frameProps, { slots }) =>
    () =>
      frameProps.active
        ? h(
            "div",
            { class: frameProps.frameClass, "data-layer": frameProps.dataLayer },
            slots.default?.(),
          )
        : slots.default?.(),
});

defineExpose({ el: contentEl });
</script>

<template>
  <component
    :is="portal ? DialogPortal : InPlace"
    :to="portal ? portalTo : undefined"
    v-bind="portal ? portalAttrs : undefined"
  >
    <PortalFrame
      :active="portal"
      :frame-class="portalClass"
      :data-layer="portal && lifted ? 1 : undefined"
    >
      <DialogOverlay
        ref="overlayEl"
        v-if="showOverlay"
        v-bind="overlayAttrs"
        :layer="overlayObject?.layer"
        :class="overlayClass"
        :data-nested="nested ? '' : undefined"
        :data-slot="(overlayAttrs['data-slot'] as string) ?? 'dialog-overlay'"
        data-raft-ui-overlay=""
      >
        <span v-if="overlayCover" aria-hidden="true" class="absolute inset-0" />
      </DialogOverlay>
      <DialogContent
        ref="contentEl"
        v-bind="{ ...attrs, class: undefined }"
        :class="contentClass"
        :style="contentStyle"
        :force-mount="forceMount"
        :as-child="asChild"
        :data-placement="placement === 'top' ? 'top' : undefined"
        :data-soft-keyboard="raised ? '' : undefined"
      @open-auto-focus="focusHandlers.onOpenAutoFocus"
      @close-auto-focus="focusHandlers.onCloseAutoFocus"
        @escape-key-down="onEscapeKeyDown"
        @pointer-down-outside="handlePointerDownOutside"
        @interact-outside="onInteractOutside"
        :data-slot="(attrs['data-slot'] as string) ?? 'dialog-content'"
      >
        <slot />
        <DialogSoftKeyboardWatch v-if="!sheetSurface" @change="keyboard = $event" />
      </DialogContent>
    </PortalFrame>
  </component>
</template>
