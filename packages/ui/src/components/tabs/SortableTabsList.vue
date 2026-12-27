<script setup lang="ts">
import type { VNode } from "vue";
import DragLift from "../drag/DragLift.vue";
import DragScope from "../drag/DragScope.vue";
import { useDragSensors } from "../drag/drag-sensors";
import type { DragSession } from "../../lib/drag-engine";
import TabsList from "./TabsList.vue";
import { tabs } from "./tabs.variants";
import { tabsUiContextKey, useTabsUi } from "./tabs-context";
import { sortableTabsContextKey } from "./tabs-sortable-context";
import type { TabsPlacement, TabsVariant } from "./tabs.variants";
import { injectTabsRootContext } from "reka-ui";

defineOptions({ name: "RaftSortableTabsList", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    value: readonly (string | number)[];
    ariaLabel?: string;
    as?: string;
    asChild?: boolean;
    variant?: TabsVariant;
    placement?: TabsPlacement;
    container?: Element | DocumentFragment | null;
  }>(),
  { variant: undefined },
);

const emit = defineEmits<{
  dragStart: [id: string | number];
  reorder: [value: (string | number)[]];
}>();

const attrs = useAttrs();
const outerUi = useTabsUi();
const ui = {
  get placement() {
    return props.placement ?? outerUi.placement;
  },
  get variant() {
    return props.variant ?? outerUi.variant;
  },
};
provide(tabsUiContextKey, ui);
const tabsRoot = injectTabsRootContext();

const activeId = ref<string | null>(null);
const overId = ref<string | null>(null);
const activeSize = ref(0);
const axis = computed<"x" | "y">(() =>
  ui.placement === "left" || ui.placement === "right" ? "y" : "x",
);
const copies = new Map<string, () => unknown>();

provide(sortableTabsContextKey, {
  value: computed(() => props.value),
  activeId,
  overId,
  activeSize,
  axis,
  copies,
});

const sensors = useDragSensors();

function onDragStart(session: DragSession) {
  activeId.value = String(session.id);
  overId.value = null;
  activeSize.value = axis.value === "x" ? session.rect.width : session.rect.height;
  emit("dragStart", session.id as string | number);
}

function onDragOver(session: DragSession) {
  overId.value = session.over ? String(session.over.id) : null;
}

function onDragEnd(session: DragSession) {
  const from = props.value.findIndex((item) => String(item) === String(session.id));
  const to = props.value.findIndex((item) => String(item) === String(session.over?.id));
  if (from >= 0 && to >= 0 && from !== to) {
    const next = [...props.value];
    const [moved] = next.splice(from, 1);
    if (moved !== undefined) next.splice(to, 0, moved);
    emit("reorder", next);
  }
  reset();
}

function reset() {
  activeId.value = null;
  overId.value = null;
  activeSize.value = 0;
}

const AddedCopy = {
  props: { render: { type: Function, default: undefined } },
  setup: (copyProps: { render?: () => unknown }) => () =>
    copyProps.render?.() as VNode | VNode[] | undefined,
};

const liftClass = computed(() => tabs(ui).tab({ className: "pointer-events-none size-full" }));
const liftContentClass = computed(() => tabs(ui).content());
const liftActive = computed(
  () => activeId.value !== null && String(tabsRoot.modelValue.value) === activeId.value,
);
</script>

<template>
  <DragScope
    v-bind="{ sensors, onDragStart, onDragOver, onDragEnd, onDragCancel: reset }"
    :auto-scroll="false"
  >
    <TabsList
      :aria-label="ariaLabel"
      :as="as"
      :as-child="asChild"
      :class="attrs.class as string"
      :data-sorting="activeId ? 'true' : undefined"
      v-bind="{ ...attrs, class: undefined }"
    >
      <slot />
    </TabsList>
    <DragLift :container="container" class="rounded-control">
      <span
        data-slot="tabs-tab"
        :data-active="liftActive ? '' : undefined"
        :class="liftClass"
      >
        <span data-slot="tabs-tab-content" :class="liftContentClass">
          <AddedCopy :render="activeId ? copies.get(activeId) : undefined" />
        </span>
      </span>
    </DragLift>
  </DragScope>
</template>
