<script setup lang="ts">
import { SelectItemText } from "reka-ui";
import { isHTMLElement } from "../../lib/owner-window";
import { useOverflowTitle } from "../../lib/use-overflow-title";
import { select } from "./select.variants";

defineOptions({ name: "RaftSelectItemText", inheritAttrs: false });

const attrs = useAttrs();
const textEl = ref<HTMLElement | null>(null);
const setTextEl = (value: unknown) => {
  if (isHTMLElement(value)) {
    textEl.value = value;
    return;
  }
  const inner = (value as { $el?: unknown } | null)?.$el;
  textEl.value = isHTMLElement(inner) ? inner : null;
};
const generatedId = useId();
const textId = computed(() => (attrs.id as string | undefined) ?? generatedId);

const syncItemLabel = () => {
  const text = textEl.value;
  const item =
    text?.closest<HTMLElement>('[role="option"]') ??
    text?.closest<HTMLElement>('[data-slot="select-item"]');
  if (item && text) item.setAttribute("aria-labelledby", text.id);
};

useOverflowTitle(textEl, () => attrs.title as string | undefined);
onMounted(syncItemLabel);
onUpdated(syncItemLabel);
const textClass = computed(() => select().itemText({ className: attrs.class as string }));
</script>

<template>
  <SelectItemText
    :ref="setTextEl"
    v-bind="{ ...attrs, class: undefined }"
    :id="textId"
    :class="textClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'select-item-text'"
  >
    <slot />
  </SelectItemText>
</template>
