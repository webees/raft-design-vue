import {
  computed,
  onBeforeUnmount,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from "vue";

import { toElement } from "../../lib/dom";
import { useDragEngine } from "./drag-context";

export type UseSortableItemOptions = {
  id: MaybeRefOrGetter<string>;
  data?: MaybeRefOrGetter<Record<string, unknown> | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** A component ref to the element to make sortable, instead of a wrapper. */
  target?: Ref<unknown>;
};

/**
 * Registers one element as both the draggable and the droppable of a sortable
 * item. Returns the binding helpers a sortable wrapper spreads on its root.
 */
export function useSortableItem(options: UseSortableItemOptions) {
  const engine = useDragEngine();
  const id = computed(() => toValue(options.id));
  const data = computed(() => toValue(options.data) ?? {});
  const disabled = computed(() => toValue(options.disabled) ?? false);
  const ownElement = ref<HTMLElement | null>(null);
  const element = computed<HTMLElement | null>(() =>
    options.target ? toElement(options.target.value) : ownElement.value,
  );
  let cleanup: (() => void) | null = null;

  function bind() {
    cleanup?.();
    cleanup = null;
    const node = element.value;
    if (!node || !engine) return;
    const registration = {
      element: node,
      get id() {
        return id.value;
      },
      get data() {
        return data.value;
      },
      get disabled() {
        return disabled.value;
      },
    };
    const offDraggable = engine.registerDraggable(registration);
    const offDroppable = engine.registerDroppable(registration);
    cleanup = () => {
      offDraggable();
      offDroppable();
    };
  }

  watch(element, bind, { flush: "post", immediate: true });
  onBeforeUnmount(() => cleanup?.());

  const dragging = computed(() => engine?.active.value?.id === id.value);
  const over = computed(() => engine?.active.value?.over?.id === id.value);

  function onPointerDown(event: PointerEvent) {
    const node = element.value;
    if (!node || !engine) return;
    engine.startPointer(event, {
      data: data.value,
      disabled: disabled.value,
      element: node,
      id: id.value,
    });
  }

  function onKeydown(event: KeyboardEvent) {
    const node = element.value;
    if (!node || !engine) return;
    const active = engine.active.value;
    if (event.code === "Space") {
      event.preventDefault();
      event.stopPropagation();
      if (!active) {
        engine.keyboard.start(
          {
            data: data.value,
            disabled: disabled.value,
            element: node,
            id: id.value,
          },
          event,
        );
      } else if (active.id === id.value) {
        engine.keyboard.drop();
      }
      return;
    }
    if (!active || active.id !== id.value) return;
    if (event.code === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      engine.keyboard.cancel();
      return;
    }
    const move = {
      ArrowDown: "down",
      ArrowUp: "up",
      ArrowLeft: "left",
      ArrowRight: "right",
    }[event.code] as "down" | "up" | "left" | "right" | undefined;
    if (!move) return;
    event.preventDefault();
    event.stopPropagation();
    engine.keyboard.move(move);
  }

  return { element, elementRef: ownElement, dragging, over, onPointerDown, onKeydown };
}
