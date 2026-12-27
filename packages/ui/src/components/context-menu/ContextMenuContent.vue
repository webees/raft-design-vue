<script setup lang="ts">
import { ContextMenuContent, ContextMenuPortal } from "reka-ui";

import { contextMenu } from "./context-menu.variants";
import MenuScrollContent from "../../lib/MenuScrollContent.vue";
import type { PopupPositionerProps } from "../../lib/frame-insets";
import { omitAttrs } from "../../lib/attrs";
import { isHTMLElement } from "../../lib/owner-window";
import { usePopupPositioner } from "../../lib/popup-positioner";
import { useContextMenuPoint } from "./context-menu-point";

defineOptions({ name: "RaftContextMenuContent", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    Pick<
      PopupPositionerProps,
      | "align"
      | "alignOffset"
      | "avoidCollisions"
      | "collisionPadding"
      | "collisionBoundary"
      | "anchor"
      | "container"
      | "side"
      | "sideOffset"
    > & {
      forceMount?: boolean;
      loop?: boolean;
      prioritizePosition?: boolean;
      sideFlip?: boolean;
      alignFlip?: boolean;
      sticky?: "partial" | "always";
      /** Where focus goes on close: `false` leaves it, an element takes it; `true` returns to the trigger. */
      finalFocus?: boolean | HTMLElement | (() => boolean | HTMLElement | undefined);
    }
  >(),
  {
    side: "right",
    sideOffset: 0,
    align: "start",
    alignOffset: 0,
    avoidCollisions: true,
    collisionPadding: undefined,
    collisionBoundary: undefined,
    anchor: undefined,
    container: null,
    forceMount: undefined,
    loop: false,
    prioritizePosition: true,
    sideFlip: false,
    alignFlip: false,
    sticky: "always",
    finalFocus: true,
  },
);

const attrs = useAttrs();
const point = useContextMenuPoint();
const referenceAnchor = computed(() => {
  if (props.anchor) return props.anchor;
  const at = point?.value;
  return at
    ? {
        getBoundingClientRect: () => new DOMRect(at.x, at.y, 0, 0),
      }
    : undefined;
});
const { bindings, setPositioner } = usePopupPositioner(props, {
  defaultPadding: 8,
  anchor: referenceAnchor,
});
const positionerClass = contextMenu().positioner();
const vars = {
  "--available-height": "var(--reka-context-menu-content-available-height)",
  "--available-width": "var(--reka-context-menu-content-available-width)",
};
const contentClass = computed(() =>
  contextMenu().content({ class: attrs.class as string | undefined }),
);
const contentAttrs = computed(() => omitAttrs(attrs, "class"));

const onCloseAutoFocus = (event: Event) => {
  const focus = typeof props.finalFocus === "function" ? props.finalFocus() : props.finalFocus;
  if (focus === false) {
    event.preventDefault();
    return;
  }
  if (isHTMLElement(focus)) {
    event.preventDefault();
    focus.focus();
  }
};
</script>

<template>
  <ContextMenuPortal :to="container ?? undefined" :force-mount="forceMount">
    <ContextMenuContent
      :ref="setPositioner"
      v-bind="{ ...contentAttrs, ...bindings }"
      :loop="loop"
      :prioritize-position="prioritizePosition"
      :side-flip="sideFlip"
      :align-flip="alignFlip"
      :sticky="sticky"
      :force-mount="forceMount"
      :class="positionerClass"
      @close-auto-focus="onCloseAutoFocus"
    >
      <MenuScrollContent
        slot-prefix="context-menu"
        :class="contentClass"
        :style="vars"
      >
        <slot />
      </MenuScrollContent>
    </ContextMenuContent>
  </ContextMenuPortal>
</template>
