<script setup lang="ts">
import { Primitive } from "reka-ui";

import { useDragElement } from "./drag-context";
import type { DragElementProps } from "./drag-element-props";

defineOptions({ name: "RaftDroppable", inheritAttrs: false });

const props = withDefaults(
  defineProps<DragElementProps & { accept?: (active: Record<string, unknown>) => boolean }>(),
  { as: "div", data: () => ({}), disabled: false },
);

const attrs = useAttrs();
const { engine, setRoot } = useDragElement((engine, element) =>
  engine.registerDroppable({
    get accept() {
      return props.accept;
    },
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
  }),
);
const over = computed(() => {
  const session = engine?.active.value;
  return session?.over?.id === props.id ? session.over : null;
});
</script>

<template>
  <Primitive
    :as="props.as"
    :ref="setRoot"
    v-bind="attrs"
    :class="props.class"
    :data-drop-id="props.id"
    :data-over="over ? '' : undefined"
    :data-placement="over?.placement"
    data-drag-droppable=""
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'droppable'"
  >
    <slot :over="over" />
  </Primitive>
</template>
