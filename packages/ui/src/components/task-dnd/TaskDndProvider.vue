<script setup lang="ts">
import { createDragEngine, type DragSession } from "../../lib/drag-engine";
import {
  createDragAnnouncements,
  dragInstructions,
  SILENT_DRAG_ANNOUNCEMENTS,
} from "../drag/drag-announcements";
import DragLiveRegion from "../drag/DragLiveRegion.vue";
import { provideDragEngine } from "../drag/drag-context";
import {
  provideTaskDnd,
  allowTaskDrop,
  type TaskDndAccessibility,
  type TaskDndProviderProps,
  type TaskDropData,
} from "./task-dnd-context";

defineOptions({ name: "RaftTaskDndProvider", inheritAttrs: false });

const props = withDefaults(defineProps<TaskDndProviderProps>(), {
  disabled: false,
  isDropAllowed: allowTaskDrop,
});

const activeId = ref<string | number | null>(null);
const activeDropId = ref<string | number | null>(null);
const activeHeight = ref<number | null>(null);
const overlay = ref(false);
const over = ref<{
  overId: string | number | null;
  overPlacement: "before" | "after" | null;
  overData?: TaskDropData;
}>({
  overId: null,
  overPlacement: null,
});

const announcements = computed(() =>
  props.describe
    ? createDragAnnouncements(props.describe, props.messages)
    : SILENT_DRAG_ANNOUNCEMENTS,
);
const instructionsId = `raft-task-dnd-instructions-${useId()}`;
const accessibility = computed<TaskDndAccessibility>(() => ({
  screenReaderInstructions: dragInstructions(props.messages),
  announcements: announcements.value,
  ...(props.accessibility as TaskDndAccessibility | undefined),
}));
const instructions = computed(() => accessibility.value.screenReaderInstructions?.draggable ?? "");

function ownDropId(session: DragSession) {
  return (session.data.dropId as string | number | undefined) ?? null;
}

function reset() {
  activeId.value = null;
  activeDropId.value = null;
  activeHeight.value = null;
  over.value = { overId: null, overPlacement: null };
}

const engine = createDragEngine({
  autoScroll: () => !overlay.value,
  disabled: () => props.disabled,
  onDragStart: (session) => {
    activeId.value = session.id;
    activeDropId.value = ownDropId(session);
    activeHeight.value = session.rect.height;
    engine.announce(
      accessibility.value.announcements?.onDragStart?.({ activeId: session.id }) ?? "",
    );
    props.onDragStart?.(session);
  },
  onDragMove: (session) => {
    over.value = {
      ...over.value,
      overPlacement: session.over?.placement ?? null,
    };
    props.onDragMove?.(session);
  },
  onDragOver: (session) => {
    over.value = {
      overId: session.over?.id ?? null,
      overPlacement: session.over?.placement ?? null,
      overData: session.over?.data,
    };
    engine.announce(
      accessibility.value.announcements?.onDragOver?.({
        activeId: session.id,
        overId: session.over?.id ?? null,
      }) ?? "",
    );
    props.onDragOver?.(session);
  },
  onDragEnd: (session) => {
    const nextOverId = session.over?.id ?? null;
    const nextOverData = session.over?.data as TaskDropData | undefined;
    const own = ownDropId(session);
    if (
      nextOverId != null &&
      nextOverId !== own &&
      props.isDropAllowed(session.id, nextOverId, nextOverData)
    ) {
      const details = {
        activeId: session.id,
        overData: nextOverData,
        overId: nextOverId,
        placement: session.over?.placement ?? null,
      };
      void Promise.resolve(props.onMove?.(details)).catch((error: unknown) => {
        props.onMoveError?.(error, details);
      });
    }
    engine.announce(
      accessibility.value.announcements?.onDragEnd?.({
        activeId: session.id,
        overId: nextOverId,
      }) ?? "",
    );
    reset();
    props.onDragEnd?.(session, "drop");
  },
  onDragCancel: (session) => {
    engine.announce(
      accessibility.value.announcements?.onDragCancel?.({ activeId: session.id }) ?? "",
    );
    reset();
    props.onDragCancel?.(session);
  },
});

provideDragEngine(engine);
provideTaskDnd({
  activeDropId: () => activeDropId.value,
  activeHeight: () => activeHeight.value,
  activeId: () => activeId.value,
  engine,
  instructionsId,
  isDropAllowed: (activeId, overId, data) => props.isDropAllowed(activeId, overId, data),
  over: () => over.value,
  overlay: () => overlay.value,
  setOverlay: (value: boolean) => {
    overlay.value = value;
  },
});
</script>

<template>
  <slot />
  <div :id="instructionsId" style="display: none">{{ instructions }}</div>
  <DragLiveRegion />
</template>
