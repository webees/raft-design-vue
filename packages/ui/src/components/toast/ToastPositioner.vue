<script setup lang="ts">
import { ToastPositioner, type ToastObject as RekaToastObject } from "reka-ui";

import { useContentCollision, type PopupPositionerProps } from "../../lib/frame-insets";
import type { ToastObject } from "./toast";
import { toast as toastStyles } from "./toast.recipe";

defineOptions({ name: "RaftToastPositioner", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    Omit<PopupPositionerProps, "anchor"> & {
      toast: ToastObject;
      class?: string;
      anchor?: Element | null;
      positionMethod?: "fixed" | "absolute";
    }
  >(),
  {
    positionMethod: "fixed",
  },
);

const attrs = useAttrs();
const rekaToast = computed(() => props.toast as unknown as RekaToastObject);
const { bindings, ref: setPositioner } = useContentCollision({
  get side() {
    return props.side;
  },
  get sideOffset() {
    return props.sideOffset;
  },
  get align() {
    return props.align;
  },
  get alignOffset() {
    return props.alignOffset;
  },
  get avoidCollisions() {
    return props.avoidCollisions;
  },
  get collisionPadding() {
    return props.collisionPadding;
  },
  get collisionBoundary() {
    return props.collisionBoundary;
  },
  get container() {
    return props.container;
  },
  get anchor() {
    return props.anchor as Element | null | undefined;
  },
});
const classes = computed(() => toastStyles().positioner({ class: props.class }));
</script>

<template>
  <ToastPositioner
    v-bind="{ ...attrs, ...bindings }"
    :ref="setPositioner"
    :toast="rekaToast"
    :position-strategy="positionMethod"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'toast-positioner'"
    :class="classes"
  >
    <slot />
  </ToastPositioner>
</template>
