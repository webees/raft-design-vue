<script setup lang="ts">
import { DropdownMenuContent, DropdownMenuPortal } from "reka-ui";
import { useDropdownContent } from "./use-dropdown-content";
import MenuScrollContent from "../../lib/MenuScrollContent.vue";
import type { PopupPositionerProps } from "../../lib/frame-insets";
import { usePopupPositioner } from "../../lib/popup-positioner";

defineOptions({ name: "RaftDropdownMenuContent", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    PopupPositionerProps & {
      loop?: boolean;
      forceMount?: boolean;
      /** Whether to return focus to its trigger on close; a function is read once on close. */
      finalFocus?: boolean | (() => boolean);
    }
  >(),
  {
    side: "bottom",
    sideOffset: 6,
    align: "start",
    alignOffset: 0,
    avoidCollisions: true,
    collisionPadding: undefined,
    collisionBoundary: undefined,
    anchor: undefined,
    container: null,
    loop: false,
    forceMount: undefined,
    finalFocus: true,
  },
);

const { positionerClass, contentClass, contentAttrs, vars } = useDropdownContent();
const { bindings, setPositioner } = usePopupPositioner(props);

function onCloseAutoFocus(event: Event) {
  const focus = typeof props.finalFocus === "function" ? props.finalFocus() : props.finalFocus;
  if (!focus) event.preventDefault();
}
</script>

<template>
  <DropdownMenuPortal :to="container ?? undefined" :force-mount="forceMount">
    <DropdownMenuContent
      :ref="setPositioner"
      v-bind="{ ...contentAttrs, ...bindings }"
      :loop="loop"
      :force-mount="forceMount"
      :class="positionerClass"
      @close-auto-focus="onCloseAutoFocus"
    >
      <MenuScrollContent slot-prefix="dropdown-menu" :class="contentClass" :style="vars">
        <slot />
      </MenuScrollContent>
    </DropdownMenuContent>
  </DropdownMenuPortal>
</template>
