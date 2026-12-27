<script setup lang="ts">
import { PopoverContent } from "reka-ui";

import { cn } from "../../lib/cn";
import { omitAttrs } from "../../lib/attrs";
import { usePortalContainerRef } from "../../lib/portal-container";
import { elementOf, useContentCollision, type PopupPositionerProps } from "../../lib/frame-insets";
import { isHTMLElement, isNode } from "../../lib/owner-window";
import { popover } from "../popover/popover.variants";
import { PopoverArrow, PopoverPortal } from "../popover";
import { useCoachMarkContext } from "./coach-mark-context";
import { coachMark } from "./coach-mark.variants";

defineOptions({ name: "RaftCoachMarkContent", inheritAttrs: false });

const props = withDefaults(
  defineProps<Omit<PopupPositionerProps, "anchor"> & { className?: string }>(),
  {
    side: "bottom",
    sideOffset: 8,
    align: "center",
    alignOffset: 0,
    avoidCollisions: true,
  },
);

const attrs = useAttrs();
const providedContainer = usePortalContainerRef();
const { anchor, popupRef, dismiss, ignoreNextDismiss } = useCoachMarkContext("Content");
const classes = computed(() =>
  cn(
    popover().content(),
    coachMark().content(),
    props.className,
    attrs.class as string | undefined,
  ),
);
const popupAttrs = computed(() => omitAttrs(attrs, "class"));
const { bindings, ref: setCollision } = useContentCollision(props, {
  defaultPadding: 8,
  container: () => props.container ?? providedContainer.value,
  anchor,
});

function setPositioner(element: unknown) {
  const resolved = elementOf(element as Element | null);
  popupRef.value = isHTMLElement(resolved) ? resolved : null;
  setCollision(resolved);
}

function onEscapeKeyDown(event: KeyboardEvent) {
  const from = event.target;
  const popup = popupRef.value;
  if (isNode(from) && popup?.contains(from)) {
    event.preventDefault();
    dismiss();
    return;
  }
  // Esc elsewhere belongs to what has focus (a composer's suggestions, an
  // edit): leave the event to it and keep the tour open.
  ignoreNextDismiss();
}
</script>

<template>
  <PopoverPortal :to="container ?? undefined">
    <PopoverContent
      :ref="setPositioner"
      v-bind="bindings"
      :reference="anchor ?? undefined"
      :class="popover().positioner()"
      @open-auto-focus.prevent
      @close-auto-focus.prevent
      @interact-outside.prevent
      @focus-outside.prevent
      @escape-key-down="onEscapeKeyDown"
    >
      <div
        v-bind="popupAttrs"
        :data-slot="(attrs['data-slot'] as string) ?? 'coach-mark-content'"
        :class="classes"
      >
        <slot />
      </div>
      <PopoverArrow />
    </PopoverContent>
  </PopoverPortal>
</template>
