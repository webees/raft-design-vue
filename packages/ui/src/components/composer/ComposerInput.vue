<script setup lang="ts">
import ScrollAreaTextarea from "../scroll-area/ScrollAreaTextarea.vue";
import { toElement } from "../../lib/dom";
import { composer } from "./composer.recipe";

defineOptions({ name: "RaftComposerInput", inheritAttrs: false });

const props = defineProps<{ class?: string; rows?: number; wrapperClassName?: string }>();
const attrs = useAttrs();
const inputClass = computed(() => composer().input({ class: props.class }));
const frameClass = computed(() => composer().inputFrame({ class: props.wrapperClassName }));
const frame = ref<unknown>(null);
const setFrame = (value: unknown) => {
  frame.value = value;
};
defineExpose({
  el: computed(() => toElement(frame.value)?.querySelector<HTMLTextAreaElement>("textarea")),
});
</script>

<template>
  <ScrollAreaTextarea
    :ref="setFrame"
    data-slot="composer-input"
    v-bind="attrs"
    :class="inputClass"
    :rows="props.rows ?? 1"
    :wrapper-class-name="frameClass"
  />
</template>
