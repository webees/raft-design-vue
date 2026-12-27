<script setup lang="ts">
import { omitAttrs } from "../../lib/attrs";
import { useTaskDnd, type TaskDropData } from "./task-dnd-context";
import { taskDnd } from "./task-dnd.recipe";

defineOptions({ name: "RaftTaskDraggable", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    class?: string;
    disabled?: boolean;
    dropData?: TaskDropData;
    dropDisabled?: boolean;
    dropId?: string | number;
    id: string | number;
  }>(),
  { disabled: false, dropDisabled: false },
);

const attrs = useAttrs();
const rootAttrs = computed(() => omitAttrs(attrs, "class", "style"));
const context = useTaskDnd();
const root = ref<HTMLElement | null>(null);

const dragging = computed(() => context?.activeId() === props.id);
const lifted = computed(() => dragging.value && context?.overlay());
const isDropOver = computed(() => context?.over().overId === (props.dropId ?? props.id));
const classes = computed(() => taskDnd().draggable({ class: props.class }));
const role = computed(() => (attrs.role as string | undefined) ?? "button");
const tabIndex = computed(() => (attrs.tabindex ?? attrs.tabIndex ?? 0) as string | number);
const ariaDisabled = computed<"true" | "false" | undefined>(() => {
  const value = attrs["aria-disabled"];
  if (value === false || value === "false") return "false";
  if (value === true || value === "true" || props.disabled) return "true";
  return undefined;
});
const ariaRoleDescription = computed(
  () => (attrs["aria-roledescription"] as string | undefined) ?? "draggable",
);
const ariaPressed = computed<boolean | "true" | "false" | "mixed" | undefined>(() => {
  const value = attrs["aria-pressed"];
  if (typeof value === "boolean" || value === "true" || value === "false" || value === "mixed") {
    return value;
  }
  return dragging.value ? "true" : undefined;
});
const ariaDescribedBy = computed(
  () => (attrs["aria-describedby"] as string | undefined) ?? context?.instructionsId,
);
const dragStyle = computed(() => {
  const session = context?.engine.active.value;
  if (!dragging.value || lifted.value || !session) return undefined;
  return {
    transform: `translate3d(${session.delta.x}px, ${session.delta.y}px, 0)`,
  };
});

watchEffect((onCleanup) => {
  const node = root.value;
  if (!node || !context) return;
  const unregisterDrag = context.engine.registerDraggable({
    data: { dropId: props.dropId },
    disabled: props.disabled,
    element: node,
    id: props.id,
  });
  const unregisterDrop =
    props.dropId == null
      ? undefined
      : context.engine.registerDroppable({
          data: props.dropData ?? {},
          disabled: props.dropDisabled,
          element: node,
          id: props.dropId,
        });
  onCleanup(() => {
    unregisterDrag();
    unregisterDrop?.();
  });
});

function onPointerDown(event: PointerEvent) {
  if (!context || !root.value) return;
  context.engine.startPointer(event, {
    data: { dropId: props.dropId },
    disabled: props.disabled,
    element: root.value,
    id: props.id,
  });
}

function onKeydown(event: KeyboardEvent) {
  if (!context || !root.value) return;
  const active = context.engine.active.value;
  if ((event.key === " " || event.key === "Enter") && !active) {
    event.preventDefault();
    context.engine.keyboard.start(
      {
        data: { dropId: props.dropId },
        disabled: props.disabled,
        element: root.value,
        id: props.id,
      },
      event,
    );
    return;
  }
  if (!active || active.id !== props.id) return;
  if (event.key === "Escape") {
    event.preventDefault();
    context.engine.keyboard.cancel();
  } else if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    context.engine.keyboard.drop();
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    context.engine.keyboard.move("down");
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    context.engine.keyboard.move("up");
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    context.engine.keyboard.move("left");
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    context.engine.keyboard.move("right");
  }
}
</script>

<template>
  <div
    ref="root"
    v-bind="rootAttrs"
    :aria-pressed="ariaPressed"
    :aria-disabled="ariaDisabled"
    :aria-describedby="ariaDescribedBy"
    :aria-roledescription="ariaRoleDescription"
    :class="classes"
    :data-disabled="props.disabled ? 'true' : undefined"
    :data-drag-origin="lifted ? '' : undefined"
    :data-dragging="dragging ? 'true' : undefined"
    :data-drop-over="isDropOver ? 'true' : undefined"
    :data-long-press-owner="props.disabled ? undefined : ''"
    data-slot="task-draggable"
    :role="role"
    :tabindex="tabIndex"
    :style="[dragStyle, attrs.style]"
    @keydown="onKeydown"
    @pointerdown="onPointerDown"
  >
    <slot />
  </div>
</template>
