<script setup lang="ts">
import { SelectItem } from "reka-ui";

import { rememberSelectActionEvent, SelectAction, useSelectActionState } from "./select-action";
import { useSelectChrome } from "./select-context";
import { select } from "./select.variants";

defineOptions({ name: "RaftSelectActionItem", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    class?: string;
    onAction?: (event: Event) => void;
    closeOnAction?: boolean;
    label?: string;
    textValue?: string;
    action?: () => void;
    close?: boolean;
    disabled?: boolean;
  }>(),
  {
    action: void 0,
    close: void 0,
    closeOnAction: false,
    disabled: false,
  },
);

const attrs = useAttrs();
const chrome = useSelectChrome();
const actionState = useSelectActionState();
const value = computed(
  () =>
    new SelectAction((event) => {
      props.onAction?.(event);
      props.action?.();
    }, props.close ?? props.closeOnAction),
);
const rememberEvent = (event: Event) => {
  const action = value.value;
  rememberSelectActionEvent(action, event);
  const key = event.type === "keydown" ? (event as KeyboardEvent).key : void 0;
  const selects = event.type === "pointerup" || key === "Enter" || key === " ";
  if (selects && actionState) actionState.close = action.close;
};
const actionClass = computed(() =>
  select({ chrome: chrome.value }).actionItem({
    className: props.class,
  }),
);
</script>

<template>
  <SelectItem
    v-bind="{ ...attrs, class: undefined }"
    :value="value"
    :disabled="disabled"
    :text-value="props.label ?? props.textValue"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'select-action-item'"
    :class="actionClass"
    @keydown.capture="rememberEvent"
    @pointerup.capture="rememberEvent"
  >
    <slot />
  </SelectItem>
</template>
