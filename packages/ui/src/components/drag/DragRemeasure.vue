<script setup lang="ts">
import { useDragEngine } from "./drag-context";

defineOptions({ name: "RaftDragRemeasure", inheritAttrs: false });
const attrs = useAttrs();
const engine = useDragEngine();

const props = defineProps<{ version?: unknown }>();

function remeasure() {
  engine?.remeasure();
}

onMounted(remeasure);
watch(
  () => props.version,
  () => nextTick(remeasure),
);
</script>

<template>
  <span aria-hidden="true" data-slot="drag-remeasure" style="display: none" v-bind="attrs" />
</template>
