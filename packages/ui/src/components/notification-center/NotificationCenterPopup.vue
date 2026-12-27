<script setup lang="ts">
import { PopoverContent } from "reka-ui";
import { PopoverPortal } from "../popover/PopoverPortal";

import { notificationCenter } from "./notification-center.recipe";
import { BASE_COLLISION_PADDING, type PopupPositionerProps } from "../../lib/frame-insets";
import { usePopupPositioner } from "../../lib/popup-positioner";
import { cn } from "../../lib/cn";

defineOptions({ name: "RaftNotificationCenterPopup", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    Omit<PopupPositionerProps, "container"> & {
      size?: "sm" | "md" | "lg";
      viewport?: "desktop" | "mobile";
      initialFocus?: boolean;
      class?: string;
      portalTo?: string | HTMLElement;
    }
  >(),
  {
    size: "md",
    viewport: "desktop",
    align: "center",
    side: "bottom",
    sideOffset: 4,
    alignOffset: 0,
    collisionPadding: undefined,
    collisionBoundary: undefined,
    anchor: undefined,
    avoidCollisions: true,
    initialFocus: false,
  },
);

const attrs = useAttrs();
const PHONE_INSET = 8;
const { bindings, setPositioner } = usePopupPositioner(props, {
  container: () => props.portalTo,
  defaultPadding: () => (props.viewport === "mobile" ? PHONE_INSET : BASE_COLLISION_PADDING),
});
const positionerClass = computed(() =>
  cn(
    "isolate z-popup outline-none data-anchor-hidden:invisible data-anchor-hidden:pointer-events-none",
    notificationCenter({ size: props.size, viewport: props.viewport }).popup({
      class: props.class,
    }),
  ),
);
const ariaLabel = computed(
  () => (attrs["aria-label"] as string | undefined) ?? "Notification center",
);
const onOpenAutoFocus = (event: Event) => {
  if (!props.initialFocus) event.preventDefault();
};
</script>

<template>
  <PopoverPortal :to="portalTo">
    <PopoverContent
      :ref="setPositioner"
      v-bind="{ ...attrs, ...bindings }"
      @open-auto-focus="onOpenAutoFocus"
      :reference="anchor ?? undefined"
      :aria-label="ariaLabel"
      data-slot="notification-center-popup"
      :data-size="size"
      :data-viewport="viewport"
      :class="positionerClass"
    >
      <slot />
    </PopoverContent>
  </PopoverPortal>
</template>
