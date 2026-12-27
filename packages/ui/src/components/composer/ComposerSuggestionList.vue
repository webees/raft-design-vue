<script setup lang="ts">
import { PopoverContent, PopoverPortal, PopoverRoot } from "reka-ui";
import { computed, ref, shallowRef } from "vue";

import { cn } from "../../lib/cn";
import { useContentCollision, type PopupPositionerProps } from "../../lib/frame-insets";
import { usePopupAnchorDismiss } from "../../lib/popup-anchor-dismiss";
import { toElement } from "../../lib/dom";
import ScrollArea from "../scroll-area/ScrollArea.vue";
import { composerSuggestionList } from "./composer-suggestion.recipe";

defineOptions({ name: "RaftComposerSuggestionList", inheritAttrs: false });

const props = withDefaults(defineProps<PopupPositionerProps & { class?: string }>(), {
  anchor: undefined,
  side: "top",
  align: "start",
  sideOffset: 8,
  alignOffset: 0,
  avoidCollisions: true,
  collisionPadding: undefined,
  collisionBoundary: undefined,
  container: null,
});

const attrs = useAttrs();
const style = composerSuggestionList();

const marker = ref<HTMLElement | null>(null);
const found = shallowRef<Element | null>(null);
const nearestPositioned = () => {
  if (!found.value?.isConnected) {
    let node = marker.value?.parentElement ?? null;
    const view = node?.ownerDocument.defaultView;
    while (node) {
      if (view?.getComputedStyle(node).position !== "static") break;
      node = node.parentElement;
    }
    found.value = node ?? marker.value?.parentElement ?? null;
  }
  return found.value;
};
const resolvedAnchor = computed<Element | null>(() => {
  void marker.value;
  return props.anchor ?? nearestPositioned();
});

const { bindings, ref: setCollision } = useContentCollision(props, {
  anchor: resolvedAnchor,
});
const setDismiss = usePopupAnchorDismiss(() => resolvedAnchor.value, "close-on-hidden");
const setPositioner = (value: unknown) => {
  setCollision(value as Parameters<typeof setCollision>[0]);
  setDismiss(value);
};
const setListRole = (value: unknown) => {
  toElement(value)
    ?.closest('[data-slot="composer-suggestion-popup"]')
    ?.setAttribute("role", "presentation");
};
const scrollArea = ref<unknown>(null);
const setScrollArea = (value: unknown) => {
  scrollArea.value = value;
  setListRole(value);
};
defineExpose({ el: computed(() => toElement(scrollArea.value)) });

const positionerClass = style.positioner();
const popupClass = style.popup();
const keepOpen = () => {};
</script>

<template>
  <span ref="marker" hidden data-slot="composer-suggestion-anchor" />
  <PopoverRoot :open="true" :modal="false" @update:open="keepOpen">
    <PopoverPortal :to="props.container ?? undefined">
      <PopoverContent
        :ref="setPositioner"
        v-bind="bindings"
        :reference="resolvedAnchor ?? undefined"
        position-method="fixed"
        data-slot="composer-suggestion-popup"
        :class="cn(positionerClass, popupClass)"
        @open-auto-focus.prevent
        @close-auto-focus.prevent
        style="
          --available-height: var(--reka-popper-available-height);
          --available-width: var(--reka-popper-available-width);
          --anchor-width: var(--reka-popper-anchor-width);
        "
      >
        <ScrollArea
          :ref="setScrollArea"
          data-slot="composer-suggestion-list"
          v-bind="attrs"
          overscroll="contain"
          :tabindex="-1"
          :class="style.root({ class: props.class })"
        >
          <slot />
        </ScrollArea>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
