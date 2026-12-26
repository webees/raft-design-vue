<script setup lang="ts">
import type { StyleValue } from "vue";

import { ownerWindow } from "../../lib/owner-window";
import { comment } from "./comment.recipe";
import { resolveCommentMarginLayout } from "./comment-margin-layout";
import { provideCommentMargin, type CommentMarginPlacement } from "./comment-margin-context";

defineOptions({ name: "RaftCommentMargin", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    as?: string;
    class?: string;
    gap?: number;
    style?: string | Record<string, string>;
  }>(),
  { as: "div", gap: 8 },
);

const attrs = useAttrs();

type Entry = { top: number; height: number; active: boolean };

const entries = reactive(new Map<string, Entry>());
const observed = new Map<Element, string>();
const animate = ref(false);

const layout = computed(() => {
  const items = [...entries].map(([id, entry]) => ({ id, top: entry.top, height: entry.height }));
  const activeId = [...entries].find(([, entry]) => entry.active)?.[0] ?? null;
  return resolveCommentMarginLayout(items, { gap: props.gap, activeId });
});

const marginClass = computed(() => comment().margin({ class: props.class }));
const marginStyle = computed<StyleValue>(() => [
  { minHeight: `${layout.value.height}px` },
  props.style,
]);
const root = ref<Element | null>(null);

function place(id: string, placement: CommentMarginPlacement | null) {
  const previous = entries.get(id);
  if (placement === null) {
    if (previous) entries.delete(id);
    return;
  }
  if (!previous && placement.top === undefined) return;
  entries.set(id, {
    top: placement.top ?? previous?.top ?? 0,
    height: placement.height ?? previous?.height ?? 0,
    active: placement.active ?? previous?.active ?? false,
  });
}

function heightOf(element: Element) {
  return element.getBoundingClientRect().height;
}

const observers = new Map<Window, ResizeObserver>();

function observe(id: string, element: Element) {
  place(id, { height: heightOf(element) });
  const view = ownerWindow(element);
  if (typeof view.ResizeObserver === "undefined") return () => {};
  let observer = observers.get(view);
  if (!observer) {
    observer = new view.ResizeObserver((records) => {
      for (const record of records) {
        const target = observed.get(record.target);
        if (target) place(target, { height: heightOf(record.target) });
      }
    });
    observers.set(view, observer);
  }
  observed.set(element, id);
  const observerForElement = observer;
  observerForElement.observe(element);
  return () => {
    observerForElement.unobserve(element);
    observed.delete(element);
  };
}

let frame: { view: Window; id: number } | null = null;

function cancelFrame() {
  if (!frame) return;
  frame.view.cancelAnimationFrame(frame.id);
  frame = null;
}

watch(
  () => entries.size,
  (size) => {
    cancelFrame();
    if (size === 0) return;
    const view = ownerWindow(root.value);
    const id = view.requestAnimationFrame(() => {
      frame = null;
      animate.value = true;
    });
    frame = { view, id };
  },
);

onBeforeUnmount(() => {
  cancelFrame();
  for (const observer of observers.values()) observer.disconnect();
  observers.clear();
  observed.clear();
});

provideCommentMargin({
  animate: () => animate.value,
  place,
  observe,
  topOf: (id) => layout.value.tops[id] ?? 0,
});
</script>

<template>
  <component
    :is="props.as"
    ref="root"
    v-bind="attrs"
    :class="marginClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'comment-margin'"
    :style="marginStyle"
  >
    <slot />
  </component>
</template>
