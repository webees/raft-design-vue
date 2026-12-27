<script setup lang="ts">
import type { FunctionalComponent, VNodeChild } from "vue";

import { cn, type ClassValue } from "../../lib/cn";
import { toElement } from "../../lib/dom";
import { ownerWindow } from "../../lib/owner-window";
import ResizableGroup from "../resizable/ResizableGroup.vue";
import ResizableHandle from "../resizable/ResizableHandle.vue";
import ResizablePanel from "../resizable/ResizablePanel.vue";
import type { PaneGridCell, PaneGridProps } from "./pane-grid";
import { DEFAULT_PANE_GRID_MESSAGES } from "./pane-grid";
import { paneGrid } from "./pane-grid.recipe";

defineOptions({ name: "RaftPaneGrid", inheritAttrs: false });

const props = withDefaults(defineProps<PaneGridProps>(), {
  orientation: "horizontal",
  maximized: null,
});
const attrs = useAttrs();

const resizeLabel = computed(() => props.messages?.resize ?? DEFAULT_PANE_GRID_MESSAGES.resize);
const rootEl = ref<HTMLElement | null>(null);
const setRoot = (el: unknown) => {
  rootEl.value = toElement(el);
};
const isMaximized = computed(
  () => Boolean(props.maximized) && props.cells.some((cell) => cell.id === props.maximized),
);

const RenderNode: FunctionalComponent<{ node?: VNodeChild }> = (p) => p.node ?? null;

let interacting = false;
let pointerWindow: Window | null = null;
let pointerId: number | null = null;
const detachPointerListeners = () => {
  pointerWindow?.removeEventListener("pointerup", endPointerInteraction);
  pointerWindow?.removeEventListener("pointercancel", endPointerInteraction);
  pointerWindow = null;
};
const endPointerInteraction = (event: PointerEvent) => {
  if (pointerId !== null && event.pointerId !== pointerId) return;
  interacting = false;
  pointerId = null;
  detachPointerListeners();
};
const startsOnHandleHitArea = (event: PointerEvent) => {
  const root = rootEl.value;
  if (!root) return false;
  const target = event.target as Element | null;
  if (target?.closest('[data-slot="resizable-handle"]')) return true;
  const margin = ownerWindow(root).matchMedia?.("(pointer:coarse)").matches ? 15 : 5;
  return [...root.querySelectorAll<HTMLElement>('[data-slot="resizable-handle"]')].some(
    (handle) => {
      const rect = handle.getBoundingClientRect();
      return (
        event.clientX >= rect.left - margin &&
        event.clientX <= rect.right + margin &&
        event.clientY >= rect.top - margin &&
        event.clientY <= rect.bottom + margin
      );
    },
  );
};
const onPointerDown = (event: PointerEvent) => {
  if (pointerId !== null || !startsOnHandleHitArea(event)) return;
  interacting = true;
  pointerId = event.pointerId;
  pointerWindow = ownerWindow(rootEl.value);
  pointerWindow.addEventListener("pointerup", endPointerInteraction);
  pointerWindow.addEventListener("pointercancel", endPointerInteraction);
};
const onKeyDown = (event: KeyboardEvent) => {
  const target = event.target as Element | null;
  if (!target?.closest('[data-slot="resizable-handle"]')) return;
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
    return;
  }
  interacting = true;
  queueMicrotask(() => {
    interacting = false;
  });
};

const onLayout = (layout: number[]) => {
  if (!interacting || !props.onResize) return;
  const sizes: Record<string, number> = {};
  props.cells.forEach((cell, index) => {
    const size = layout[index];
    if (typeof size === "number") sizes[cell.id] = size;
  });
  props.onResize(sizes);
};

const mergedClass = computed(() => cn(props.className, attrs.class as ClassValue));
const rootClass = computed(() =>
  paneGrid({ orientation: props.orientation }).maximizedRoot({ className: mergedClass.value }),
);

const cellClass = (cell: PaneGridCell, index: number) =>
  paneGrid({ orientation: props.orientation, seam: index > 0 }).cell({ className: cell.className });

onBeforeUnmount(() => {
  interacting = false;
  pointerId = null;
  detachPointerListeners();
});
</script>

<template>
  <div
    v-if="isMaximized"
    :ref="setRoot"
    v-bind="{ ...attrs, class: undefined }"
    data-slot="pane-grid"
    :data-orientation="props.orientation"
    :data-maximized="props.maximized"
    :class="rootClass"
  >
    <div
      v-for="cell in props.cells"
      :key="cell.id"
      v-bind="cell.data"
      data-slot="pane-grid-cell"
      :class="
        paneGrid({
          orientation: props.orientation,
          shown:
            cell.id === props.maximized ? 'front' : cell.keepWhenMaximized ? 'kept' : 'hidden',
        }).maximizedCell({ className: cell.className })
      "
      :style="
        cell.id !== props.maximized && cell.keepWhenMaximized
          ? props.orientation === 'horizontal'
            ? { width: `${cell.size}px` }
            : { height: `${cell.size}px` }
          : undefined
      "
    >
      <RenderNode :node="cell.content" />
    </div>
  </div>
  <ResizableGroup
    v-else
    :ref="setRoot"
    v-bind="{ ...attrs, class: undefined }"
    :key="props.layoutKey"
    data-slot="pane-grid"
    :data-orientation="props.orientation"
    :data-maximized="undefined"
    :orientation="props.orientation"
    :class="mergedClass"
    @pointerdown="onPointerDown"
    @keydown.capture="onKeyDown"
    @layout="onLayout"
  >
    <template v-for="(cell, index) in props.cells" :key="cell.id">
      <ResizableHandle
        v-if="index > 0"
        :disabled="Boolean(cell.fixed || props.cells[index - 1]?.fixed)"
        :aria-label="resizeLabel"
      />
      <ResizablePanel
        v-bind="cell.data"
        :id="cell.id"
        data-slot="pane-grid-cell"
        size-unit="px"
        :default-size="cell.size"
        :min-size="cell.fixed ? cell.size : cell.min"
        :max-size="cell.fixed ? cell.size : cell.max"
        :class="cellClass(cell, index)"
        :style="{ overflow: 'hidden' }"
      >
        <RenderNode :node="cell.content" />
      </ResizablePanel>
    </template>
  </ResizableGroup>
</template>
