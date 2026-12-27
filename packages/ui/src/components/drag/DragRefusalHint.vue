<script setup lang="ts">
import { drag } from "./drag.recipe";
import { useDragEngine } from "./drag-context";
import { dragPointer } from "./drag-lift";
import type { FloatingDragProps } from "./floating-props";
import { placeRefusalHint } from "./drag-refusal-hint";
import { ownerDocument, ownerWindow } from "../../lib/owner-window";
import { useOverlayPortalNodeRef } from "../../lib/portal-container";

defineOptions({ name: "RaftDragRefusalHint", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    FloatingDragProps & {
      /** Why the place under the hand won't take the item. Falls back to the live announcement. */
      message?: string;
      /** Render the chip in another element; the body by default. */
      to?: Element | DocumentFragment | null;
    }
  >(),
  { to: undefined },
);

const attrs = useAttrs();
const engine = useDragEngine();
const defaultPortal = useOverlayPortalNodeRef();
const body = typeof document === "undefined" ? null : document.body;
const portalTarget = computed(() => {
  if (props.to !== undefined) return props.to ?? body ?? "body";
  return props.container ?? defaultPortal.value ?? "body";
});
const dragging = computed(() => engine?.active.value ?? null);
const announcement = computed(() => engine?.message.value ?? "");
const chip = ref<HTMLElement | null>(null);
const classes = computed(() => drag().hint({ className: props.class }));

let frame = 0;
let frameWindow: Window | null = null;
let observer: ResizeObserver | null = null;
let refusalRoot: HTMLElement | null = null;

function stop() {
  if (frame && frameWindow) frameWindow.cancelAnimationFrame(frame);
  frame = 0;
  frameWindow = null;
  observer?.disconnect();
  observer = null;
  refusalRoot?.removeAttribute("data-drag-refused");
  refusalRoot = null;
}

watch(
  dragging,
  (session) => {
    stop();
    const node = chip.value;
    if (!session || !node) return;
    const doc = ownerDocument(node);
    const view = ownerWindow(node);
    const root = doc.documentElement;
    refusalRoot = root;
    root.setAttribute("data-drag-refused", "");
    const size = { width: node.offsetWidth, height: node.offsetHeight };
    if (typeof view.ResizeObserver !== "undefined") {
      observer = new view.ResizeObserver(() => {
        size.width = node.offsetWidth;
        size.height = node.offsetHeight;
      });
      observer.observe(node);
    }
    frameWindow = view;
    const tick = () => {
      const lift = doc.querySelector<HTMLElement>("[data-slot=drag-lift]")?.getBoundingClientRect();
      let point = dragPointer();
      if ((session.keyboard || !point) && lift) {
        point = { x: lift.right, y: lift.top + lift.height / 2 };
      }
      if (point) {
        const at = placeRefusalHint(point, size, lift ?? null, {
          width: view.innerWidth,
          height: view.innerHeight,
        });
        node.style.transform = `translate(${at.x}px, ${at.y}px)`;
        node.style.visibility = "visible";
      }
      if (typeof view.requestAnimationFrame === "function") {
        frame = view.requestAnimationFrame(tick);
      }
    };
    tick();
  },
  { immediate: true, flush: "post" },
);

onBeforeUnmount(stop);
</script>

<template>
  <Teleport
    v-if="dragging"
    :to="portalTarget"
  >
    <div
      ref="chip"
      v-bind="{ ...attrs, class: undefined, style: undefined }"
      data-slot="drag-refusal-hint"
      aria-hidden="true"
      :class="classes"
      :style="[{ visibility: 'hidden' }, props.style]"
    >
      <slot>{{ props.message ?? announcement }}</slot>
    </div>
  </Teleport>
</template>
