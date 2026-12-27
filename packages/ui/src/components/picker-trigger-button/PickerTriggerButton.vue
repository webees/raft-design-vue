<script setup lang="ts">
import { Primitive } from "reka-ui";

import { useBaseButtonState, type BaseButtonProps } from "../../lib/button-interaction";
import { cn } from "../../lib/cn";
import { toElement } from "../../lib/dom";
import { pickerTriggerButton } from "./picker-trigger-button.variants";

defineOptions({ name: "RaftPickerTriggerButton", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    BaseButtonProps & {
      hasValue?: boolean;
      invalid?: boolean;
      class?: string;
    }
  >(),
  {
    hasValue: false,
    invalid: false,
    disabled: false,
    focusableWhenDisabled: false,
    nativeButton: undefined,
    as: undefined,
    type: undefined,
    asChild: false,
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
  type: resolvedType,
  role: resolvedRole,
  tabindex: resolvedTabindex,
  ariaDisabled: resolvedAriaDisabled,
} = useBaseButtonState({
  props: {
    nativeButton: props.nativeButton,
    focusableWhenDisabled: props.focusableWhenDisabled,
    disabled: props.disabled,
    type: props.type,
    as: props.as,
    asChild: props.asChild,
  },
  attrs,
  slots,
});
const rootAttrs = computed(() => ({
  ...forwardedAttrs.value,
  type: resolvedType.value,
  role: resolvedRole.value,
  disabled: nativeDisabled.value ? true : undefined,
  tabindex: resolvedTabindex.value,
  "aria-disabled": resolvedAriaDisabled.value,
  "data-disabled": disabled.value ? "" : undefined,
  "data-has-value": props.hasValue ? "" : attrs["data-has-value"],
  "data-invalid": props.invalid ? "" : attrs["data-invalid"],
  "data-slot": (attrs["data-slot"] as string | undefined) ?? "picker-trigger-button",
}));
const triggerClass = computed(() =>
  cn(pickerTriggerButton(), props.class, attrs.class as string | undefined),
);
const buttonEl = ref<HTMLElement | null>(null);
const setButtonEl = (value: unknown) => {
  buttonEl.value = toElement(value);
};
defineExpose({ el: buttonEl });
</script>

<template>
  <Primitive
    :ref="setButtonEl"
    :as="props.as ?? 'button'"
    :as-child="props.asChild"
    v-bind="rootAttrs"
    :class="triggerClass"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @pointerdown="onPointerdown"
    @mousedown="onMousedown"
  >
    <slot />
  </Primitive>
</template>
