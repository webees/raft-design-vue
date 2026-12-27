<script setup lang="ts">
import type { VNode } from "vue";
import { drag } from "./drag.recipe";
import { useDragEngine } from "./drag-context";
import type { FloatingDragProps } from "./floating-props";
import type { DragEndReason, DragSession } from "../../lib/drag-engine";
import { isElement, ownerDocument, ownerWindow } from "../../lib/owner-window";
import { useOverlayPortalNodeRef } from "../../lib/portal-container";
import {
  DRAG_KEYBOARD_OFFSET_PX,
  DRAG_SETTLE,
  type DragModifierArgs,
  type DragTransform,
  autoScrollAt,
  resetDragPointer,
  setDragPointer,
  trackDragPointer,
} from "./drag-lift";

defineOptions({ name: "RaftDragLift", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    FloatingDragProps & {
      autoScroll?: boolean;
      modifiers?: ((args: DragModifierArgs) => DragTransform)[];
      zIndex?: number;
    }
  >(),
  { autoScroll: true, zIndex: 999 },
);

const attrs = useAttrs();
const engine = useDragEngine();
const defaultPortal = useOverlayPortalNodeRef();
const portalTarget = computed(() =>
  props.container === undefined ? defaultPortal.value : props.container,
);
const active = computed(() => engine?.active.value ?? null);
const settling = computed(() => (active.value ? null : (engine?.settling.value ?? null)));
const session = computed(() => active.value ?? settling.value?.session ?? null);
const slots = useSlots();
// dnd-kit keeps the overlay node alive through the drop animation; upstream
// clears `activeId` immediately, so the last frame has to be frozen here.
let snapshot: VNode[] = [];
const LiftContent = () => {
  if (active.value) {
    snapshot = slots.default?.({ active: active.value }) ?? [];
    return snapshot;
  }
  return settling.value ? snapshot : null;
};
const gliding = ref(false);
const dir = computed(() => {
  const element = session.value?.data.element;
  return isElement(element)
    ? ownerWindow(element).getComputedStyle(element).direction || undefined
    : undefined;
});
const classes = computed(() => drag().lift({ class: props.class }));
const style = computed(() => {
  const current = session.value;
  if (!current) return {};
  const settle = settling.value;
  const glides = Boolean(settle && gliding.value);
  const transform = settle && glides ? dropDelta(current, settle.reason) : liftedDelta(current);
  return {
    position: "fixed" as const,
    left: `${current.rect.left + transform.x}px`,
    top: `${current.rect.top + transform.y}px`,
    width: `${current.rect.width}px`,
    height: `${current.rect.height}px`,
    zIndex: props.zIndex,
    transition: glides
      ? `left ${DRAG_SETTLE.duration}ms ${DRAG_SETTLE.easing}, top ${DRAG_SETTLE.duration}ms ${DRAG_SETTLE.easing}`
      : undefined,
    ...(typeof props.style === "string" ? {} : props.style),
  };
});

function liftedDelta(current: DragSession): DragTransform {
  let transform: DragTransform = { ...current.delta };
  if (current.keyboard) {
    transform.x += DRAG_KEYBOARD_OFFSET_PX;
    transform.y += DRAG_KEYBOARD_OFFSET_PX;
  }
  for (const modifier of props.modifiers ?? []) {
    transform = modifier({
      transform,
      activeNodeRect: current.rect,
      activatorEvent: current.activatorEvent,
    });
  }
  return transform;
}

/** The copy lands in the droppable it dropped on, or back home on a cancel. */
function dropDelta(current: DragSession, reason: DragEndReason): DragTransform {
  const target = reason === "drop" && current.over ? current.over.rect : current.rect;
  return { x: target.left - current.rect.left, y: target.top - current.rect.top };
}

watch(
  settling,
  (value) => {
    gliding.value = false;
    const element = value?.session.data.element;
    if (!value || !isElement(element)) return;
    const view = ownerWindow(element);
    if (typeof view.requestAnimationFrame !== "function") return;
    view.requestAnimationFrame(() => {
      if (settling.value) gliding.value = true;
    });
  },
  { immediate: true },
);

let frame = 0;
let frameWindow: Window | null = null;
let cleanup: (() => void) | null = null;

function stopSession() {
  cleanup?.();
  cleanup = null;
  if (frame && frameWindow) frameWindow.cancelAnimationFrame(frame);
  frame = 0;
  frameWindow = null;
  resetDragPointer();
}

watch(
  [active, () => props.autoScroll],
  ([session]) => {
    stopSession();
    const element = session?.data.element;
    if (!session || !isElement(element)) return;
    const doc = ownerDocument(element);
    const view = ownerWindow(element);
    const root = doc.documentElement;
    root.setAttribute("data-dragging", "");
    setDragPointer(session.pointer.x, session.pointer.y);

    const onMove = (event: PointerEvent | TouchEvent) => trackDragPointer(event);
    const onBlur = () => engine?.cancel();
    const onVisibility = () => {
      if (doc.visibilityState === "hidden") engine?.cancel();
    };
    view.addEventListener("pointermove", onMove, { capture: true, passive: true });
    view.addEventListener("touchmove", onMove, { capture: true, passive: true });
    view.addEventListener("blur", onBlur);
    doc.addEventListener("visibilitychange", onVisibility);

    const tick = () => {
      const point = session.pointer;
      if (point) autoScrollAt(point.x, point.y, doc);
      frame = view.requestAnimationFrame(tick);
    };
    if (props.autoScroll && !session.keyboard && typeof view.requestAnimationFrame === "function") {
      frameWindow = view;
      frame = view.requestAnimationFrame(tick);
    }

    cleanup = () => {
      root.removeAttribute("data-dragging");
      view.removeEventListener("pointermove", onMove, { capture: true });
      view.removeEventListener("touchmove", onMove, { capture: true });
      view.removeEventListener("blur", onBlur);
      doc.removeEventListener("visibilitychange", onVisibility);
    };
  },
  { immediate: true },
);

onBeforeUnmount(stopSession);
</script>

<template>
  <Teleport
    :to="portalTarget ?? undefined"
    :disabled="!session || portalTarget === null"
  >
    <div v-if="session" data-slot="drag-lift-portal" class="contents" :dir="dir">
      <div
        v-bind="{ ...attrs, class: undefined, style: undefined }"
        :class="classes"
        :style="style"
        :data-settling="gliding ? '' : undefined"
        data-slot="drag-lift"
      >
        <LiftContent />
      </div>
    </div>
  </Teleport>
</template>
