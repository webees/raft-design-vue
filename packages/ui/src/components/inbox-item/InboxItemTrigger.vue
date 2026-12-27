<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";

import { omitAttrs } from "../../lib/attrs";
import { callHandlers } from "../../lib/call-handlers";
import { inboxItemDisabledKey } from "./inbox-item-context";
import { inboxItemRecipe } from "./inbox-item.recipe";

defineOptions({ name: "RaftInboxItemTrigger", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    as?: string | Component;
    asChild?: boolean;
    class?: string;
  }>(),
  { as: "button", asChild: false },
);
const attrs = useAttrs();
const inheritedDisabled = inject(inboxItemDisabledKey, undefined);
const disabled = computed(() => inheritedDisabled?.value ?? false);
const customElement = computed(() => props.asChild || props.as !== "button");
const rootClass = computed(() =>
  inboxItemRecipe().itemTrigger({
    class: [props.class, attrs.class].filter(Boolean).join(" "),
  }),
);
const triggerAttrs = computed(() => {
  const rest = omitAttrs(attrs, "class", "onClick");
  return {
    ...(props.asChild ? { as: props.as, asChild: true } : {}),
    type: customElement.value ? void 0 : "button",
    "aria-disabled": disabled.value ? "true" : void 0,
    "data-disabled": disabled.value ? "true" : void 0,
    "data-slot": "inbox-item-open",
    disabled: customElement.value ? void 0 : disabled.value,
    tabindex: disabled.value && customElement.value ? -1 : void 0,
    ...rest,
  };
});
const onClick = (event: MouseEvent) => {
  if (disabled.value) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  callHandlers(attrs.onClick, event);
};
</script>

<template>
  <component
    :is="props.asChild ? Primitive : props.as"
    v-bind="triggerAttrs"
    :class="rootClass"
    @click="onClick"
  >
    <slot />
  </component>
</template>
