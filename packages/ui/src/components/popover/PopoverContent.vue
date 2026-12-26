<script setup lang="ts">
import { PopoverContent, PopoverPortal } from "reka-ui";
import PopoverArrow from "./PopoverArrow.vue";
import PopoverPopup from "./PopoverPopup.vue";
import type { PopupPositionerProps } from "../../lib/frame-insets";
import { omitAttrs } from "../../lib/attrs";
import { createFocusHandlers, type FocusTarget } from "../../lib/focus-target";
import { usePopupPositioner } from "../../lib/popup-positioner";
import { providePopoverSize } from "./popover-context";
import { popover, type PopoverSize } from "./popover.variants";

defineOptions({ name: "RaftPopoverContent", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    PopupPositionerProps & {
      arrow?: boolean;
      size?: PopoverSize;
      forceMount?: boolean;
      initialFocus?: FocusTarget;
      finalFocus?: FocusTarget;
      arrowPadding?: number;
      positionMethod?: "absolute" | "fixed";
      sticky?: "partial" | "always";
      onOpenAutoFocus?: (event: Event) => void;
      onCloseAutoFocus?: (event: Event) => void;
    }
  >(),
  {
    anchor: null,
    side: "bottom",
    sideOffset: 4,
    align: "start",
    alignOffset: 0,
    avoidCollisions: true,
    collisionPadding: undefined,
    collisionBoundary: undefined,
    container: null,
    arrow: true,
    size: "default",
    forceMount: undefined,
    initialFocus: undefined,
    finalFocus: undefined,
    positionMethod: "fixed",
  },
);

const attrs = useAttrs();
const { bindings, setPositioner } = usePopupPositioner(props);
const positionerClass = popover().positioner();
const positionerAttrs = computed(() =>
  omitAttrs(attrs, "class", "style", "data-slot", "data-size"),
);
const popupAttrs = computed(() => {
  const overrides: Record<string, unknown> = {};
  for (const key of ["style", "data-slot", "data-size"] as const) {
    const value = attrs[key];
    if (value !== undefined) overrides[key] = value;
  }
  return overrides;
});

let closeCallbackHandled = false;
const focusHandlers = createFocusHandlers(
  () => props.initialFocus,
  () => props.finalFocus,
  {
    onOpenAutoFocus: (event) => props.onOpenAutoFocus?.(event),
    onCloseAutoFocus: (event) => {
      if (closeCallbackHandled) return;
      closeCallbackHandled = true;
      props.onCloseAutoFocus?.(event);
    },
  },
);
const onOpenAutoFocus = (event: Event) => {
  closeCallbackHandled = false;
  focusHandlers.onOpenAutoFocus(event);
};
const { onCloseAutoFocus } = focusHandlers;

providePopoverSize(() => props.size);
</script>

<template>
  <PopoverPortal :to="container ?? undefined" :force-mount="forceMount">
    <PopoverContent
      :ref="setPositioner"
      v-bind="{ ...positionerAttrs, ...bindings }"
      :reference="anchor ?? undefined"
      :force-mount="forceMount"
      :arrow-padding="arrowPadding"
      :position-strategy="positionMethod"
      :sticky="sticky"
      data-slot="popover-positioner"
      :class="positionerClass"
      @open-auto-focus="onOpenAutoFocus"
      @close-auto-focus="onCloseAutoFocus"
      style="
        --available-height: var(--reka-popper-available-height);
        --transform-origin: var(--reka-popper-transform-origin);
      "
    >
      <PopoverPopup :class="attrs.class" v-bind="popupAttrs">
        <slot />
      </PopoverPopup>
      <PopoverArrow v-if="arrow" />
    </PopoverContent>
  </PopoverPortal>
</template>
