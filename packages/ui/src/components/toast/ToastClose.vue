<script setup lang="ts">
import { Comment, Fragment, Text, type VNodeChild } from "vue";
import { ToastClose } from "reka-ui";

import { toast as toastStyles } from "./toast.recipe";
import ToastNode from "./ToastNode";

defineOptions({ name: "RaftToastClose", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const slots = useSlots();

function isTextual(node: VNodeChild): boolean {
  if (node == null || typeof node === "boolean") return true;
  if (typeof node === "string" || typeof node === "number") return true;
  if (typeof node !== "object" || !("type" in node)) return true;
  if (node.type === Comment || node.type === Text) return true;
  if (node.type === Fragment) {
    return Array.isArray(node.children) && node.children.every((child) => isTextual(child));
  }
  return false;
}

const content = computed(() => slots.default?.());
const usesDefaultText = computed(() => !content.value?.length);
const closeContent = computed(() =>
  usesDefaultText.value || content.value?.every((node) => isTextual(node)) ? "text" : "icon",
);
const ariaLabel = computed(
  () => attrs["aria-label"] ?? (closeContent.value === "icon" ? "Dismiss toast" : undefined),
);
</script>

<template>
  <ToastClose
    v-bind="attrs"
    :aria-label="ariaLabel"
    :data-slot="(attrs['data-slot'] as string) ?? 'toast-close'"
    :data-content="attrs['data-content'] ?? closeContent"
    :class="toastStyles().close({ class: props.class })"
  >
    <ToastNode v-if="content?.length" :node="content" />
    <template v-else>Dismiss</template>
  </ToastClose>
</template>
