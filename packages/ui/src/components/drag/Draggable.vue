<script setup lang="ts">
import { Primitive } from "reka-ui";

import { toElement } from "../../lib/dom";
import { useDragElement } from "./drag-context";
import type { DragElementProps } from "./drag-element-props";

defineOptions({ name: "RaftDraggable", inheritAttrs: false });

const props = withDefaults(defineProps<DragElementProps>(), {
  as: "div",
  disabled: false,
  data: () => ({}),
});

const attrs = useAttrs();
function registration(element: HTMLElement) {
  return {
    get data() {
      return props.data;
    },
    get disabled() {
      return props.disabled;
    },
    element,
    get id() {
      return props.id;
    },
  };
}

const { engine, root, setRoot } = useDragElement((engine, element) =>
  engine.registerDraggable(registration(element)),
);

const dragging = computed(() => engine?.active.value?.id === props.id);

function onPointerDown(event: PointerEvent) {
  const node = toElement<HTMLElement>(root.value);
  if (!engine || !node) return;
  engine.startPointer(event, registration(node));
}

function onKeydown(event: KeyboardEvent) {
  const node = toElement<HTMLElement>(root.value);
  if (!engine || !node) return;
  const active = engine.active.value;
  if (event.code === "Space") {
    if (!active) {
      event.preventDefault();
      engine.keyboard.start(registration(node), event);
    } else if (active.id === props.id) {
      event.preventDefault();
      engine.keyboard.drop();
    }
    return;
  }
  if (!active || active.id !== props.id) return;
  const move = {
    ArrowDown: "down",
    ArrowUp: "up",
    ArrowLeft: "left",
    ArrowRight: "right",
  }[event.code] as "down" | "up" | "left" | "right" | undefined;
  if (event.code === "Escape") {
    event.preventDefault();
    engine.keyboard.cancel();
  } else if (move) {
    event.preventDefault();
    engine.keyboard.move(move);
  }
}
</script>

<template>
  <Primitive
    :as="props.as"
    :ref="setRoot"
    v-bind="attrs"
    :class="props.class"
    :data-drag-id="props.id"
    :data-dragging="dragging ? '' : undefined"
    data-drag-draggable=""
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'draggable'"
    :role="(attrs.role as string | undefined) ?? 'button'"
    :tabindex="(attrs.tabindex as string | undefined) ?? '0'"
    :aria-disabled="(attrs['aria-disabled'] as string | undefined) ?? (props.disabled || undefined)"
    @pointerdown="onPointerDown"
    @keydown="onKeydown"
  >
    <slot :dragging="dragging" />
  </Primitive>
</template>
