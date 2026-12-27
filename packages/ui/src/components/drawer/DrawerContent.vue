<script setup lang="ts">
import { DrawerContent, DrawerViewport, injectDrawerRootContext } from "reka-ui";

import { omitAttrs } from "../../lib/attrs";
import { callHandlers } from "../../lib/call-handlers";
import { cn } from "../../lib/cn";
import {
  createFocusHandlers,
  focusResolvedTarget,
  resolveFocusTarget,
  type FocusTarget,
} from "../../lib/focus-target";
import { isHTMLElement } from "../../lib/owner-window";
import { usePresenceStyle } from "../../lib/presence-style";
import { useDrawerConfig, useDrawerRecipe } from "./drawer-context";
import { provideDialogSheetReset } from "../dialog/dialog-sheet-context";
import { providePopupSheet } from "../../lib/popup-boundary";
import DrawerOverlay from "./DrawerOverlay.vue";
import { DrawerPortal } from "./DrawerPortal";

defineOptions({ name: "RaftDrawerContent", inheritAttrs: false });

interface DrawerPortalProps {
  to?: string | HTMLElement;
  disabled?: boolean;
  class?: string;
  className?: string;
  [key: string]: unknown;
}

const props = withDefaults(
  defineProps<{
    class?: string;
    portalTo?: string | HTMLElement;
    portalProps?: DrawerPortalProps;
    initialFocus?: FocusTarget;
    finalFocus?: FocusTarget;
  }>(),
  {
    initialFocus: undefined,
    finalFocus: undefined,
  },
);

const attrs = useAttrs();
const contentAttrs = computed(() => omitAttrs(attrs, "onCloseAutoFocus"));
const portalClass = computed(() => cn(props.portalProps?.className, props.portalProps?.class));
const portalAttrs = computed(() => {
  const {
    to: _to,
    disabled: _disabled,
    class: _class,
    className: _className,
    ...rest
  } = props.portalProps ?? {};
  return rest;
});
const config = useDrawerConfig();
const variants = useDrawerRecipe();
const popupClass = computed(() => variants.value.popup({ class: props.class }));
const contentClass = computed(() => variants.value.content());
const viewportClass = computed(() => variants.value.viewport());
const swipeHandleClass = computed(() => variants.value.swipeHandle());
const showSwipeHandle = computed(() => config.hasSnapPoints || config.swipeDirection === "down");

const surface = ref<HTMLElement | null>(null);
const popup = ref<Element | null>(null);
const root = injectDrawerRootContext(null);
let wasOpen = false;
let closeGeneration = 0;
let closeFinalFocus: boolean | HTMLElement | undefined;
let closeFocusResolved = false;
let closeFocusHandled = false;
const staticFocus = (value: FocusTarget | undefined) =>
  typeof value === "function" ? false : value;
const { onOpenAutoFocus, onCloseAutoFocus } = createFocusHandlers(
  () => props.initialFocus,
  () => (closeFocusResolved ? closeFinalFocus : props.finalFocus),
  {
    functionOnlyOpen: true,
    onCloseAutoFocus: (event) => {
      callHandlers(attrs.onCloseAutoFocus, event);
      if (closeFocusHandled) event.preventDefault();
    },
  },
);
watch(
  () => root?.open.value ?? false,
  (open) => {
    if (open) {
      wasOpen = true;
      closeGeneration += 1;
      closeFinalFocus = undefined;
      closeFocusResolved = false;
      closeFocusHandled = false;
      return;
    }
    if (!wasOpen) return;
    wasOpen = false;
    const resolved = resolveFocusTarget(props.finalFocus);
    closeFinalFocus = resolved;
    closeFocusResolved = true;
    if (resolved !== false && !isHTMLElement(resolved)) return;
    closeFocusHandled = true;
    const generation = ++closeGeneration;
    void nextTick(() => {
      if (generation !== closeGeneration || (root?.open.value ?? false)) return;
      focusResolvedTarget(resolved);
    });
  },
  { immediate: true, flush: "post" },
);
usePresenceStyle(() => root?.open.value ?? false, popup);
provideDialogSheetReset();
// A popup opened in the drawer stays in it, under its head.
providePopupSheet({
  head: () => surface.value?.querySelector('[data-slot="drawer-header"]') ?? null,
  surface: () => surface.value,
});
</script>

<template>
  <DrawerPortal
    v-bind="portalAttrs"
    :to="props.portalProps?.to ?? portalTo"
    :disabled="props.portalProps?.disabled"
    :class="portalClass"
  >
    <DrawerOverlay v-if="config.modal === true" />
    <DrawerViewport data-slot="drawer-viewport" :class="viewportClass">
      <DrawerContent
        ref="popup"
        v-bind="contentAttrs"
        :initial-focus="staticFocus(props.initialFocus)"
        :final-focus="staticFocus(props.finalFocus)"
        :data-slot="(attrs['data-slot'] as string | undefined) ?? 'drawer-popup'"
        :class="popupClass"
        @open-auto-focus="onOpenAutoFocus"
        @close-auto-focus="onCloseAutoFocus"
      >
        <div
          v-if="showSwipeHandle"
          data-slot="drawer-swipe-handle"
          aria-hidden="true"
          :class="swipeHandleClass"
        />
        <div ref="surface" data-slot="drawer-content" :class="contentClass">
          <slot />
        </div>
      </DrawerContent>
    </DrawerViewport>
  </DrawerPortal>
</template>
