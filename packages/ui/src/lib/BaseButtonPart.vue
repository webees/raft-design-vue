<script setup lang="ts">
import type { Component, ComponentPublicInstance } from "vue";
import { Primitive } from "reka-ui";
import { useBaseButtonState } from "./button-interaction";
import { cn } from "./cn";
import { toElement } from "./dom";

defineOptions({ name: "RaftBaseButtonPart", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    nativeButton?: boolean;
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
    type?: "button" | "submit" | "reset";
    as?: string | Component;
    asChild?: boolean;
    dataSlot?: string;
    forcedDataSlot?: string;
    defaults?: Record<string, unknown>;
  }>(),
  {
    nativeButton: undefined,
    disabled: false,
    focusableWhenDisabled: false,
    type: undefined,
    as: undefined,
    asChild: false,
    dataSlot: undefined,
    forcedDataSlot: undefined,
    defaults: undefined,
  },
);

const attrs = useAttrs();
const slots = useSlots();
const {
  onClick,
  onKeydown,
  onKeyup,
  onPointerdown,
  onMousedown,
  forwardedAttrs,
  disabled,
  nativeDisabled,
  nativeButton,
  type,
  role,
  tabindex,
  ariaDisabled,
} = useBaseButtonState({ props, attrs, slots });
const rootAttrs = computed(() => {
  const base = {
    type: type.value,
    role: role.value,
    disabled: nativeDisabled.value ? true : undefined,
    tabindex: tabindex.value,
    "aria-disabled": ariaDisabled.value,
    "data-disabled": disabled.value ? "" : undefined,
    ...(props.dataSlot ? { "data-slot": props.dataSlot } : {}),
    ...props.defaults,
  };
  return props.forcedDataSlot
    ? { ...base, ...forwardedAttrs.value, "data-slot": props.forcedDataSlot }
    : { ...base, ...forwardedAttrs.value };
});
const rootClass = computed(() => cn(attrs.class as string | undefined));
const element = ref<HTMLElement | null>(null);
const setElement = (value: Element | ComponentPublicInstance | null) => {
  element.value = toElement(value);
};
defineExpose({ el: element });
</script>

<template>
  <Primitive
    :ref="setElement"
    :as="props.as ?? (nativeButton ? 'button' : 'div')"
    :as-child="props.asChild"
    v-bind="rootAttrs"
    :class="rootClass"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @pointerdown="onPointerdown"
    @mousedown="onMousedown"
  >
    <slot />
  </Primitive>
</template>
