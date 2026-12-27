<script setup lang="ts">
import { Primitive } from "reka-ui";
import { type BaseButtonProps, useBaseButtonState } from "../../lib/button-interaction";
import { ButtonAsChild } from "./ButtonAsChild";
import ButtonContent from "./ButtonContent.vue";
import {
  buttonVariants,
  FRAMELESS_VARIANTS,
  ICON_SIZES,
  type ButtonSize,
  type ButtonVariant,
} from "./button.variants";

defineOptions({ name: "RaftButton", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    BaseButtonProps & {
      variant?: ButtonVariant;
      size?: ButtonSize;
      loading?: boolean;
      loadingLabel?: string;
    }
  >(),
  {
    variant: "default",
    size: "md",
    loading: false,
    loadingLabel: "Loading",
    disabled: false,
    focusableWhenDisabled: false,
    nativeButton: undefined,
    type: undefined,
    as: "button",
    asChild: false,
  },
);

const attrs = useAttrs();
const slots = useSlots();
const interactionProps: BaseButtonProps = {
  get nativeButton() {
    return props.nativeButton;
  },
  get disabled() {
    return props.disabled || props.loading;
  },
  get focusableWhenDisabled() {
    return props.focusableWhenDisabled || (props.loading && !props.disabled);
  },
  get type() {
    return props.type;
  },
  get as() {
    return props.as;
  },
  get asChild() {
    return props.asChild;
  },
};
const {
  onClick,
  onKeydown,
  onKeyup,
  onPointerdown,
  onMousedown,
  forwardedAttrs,
  nativeDisabled,
  focusableWhenDisabled: isFocusableWhenDisabled,
  type,
  role,
  tabindex,
  ariaDisabled,
} = useBaseButtonState({
  props: interactionProps,
  attrs,
  slots,
  stopImmediateOnDisabledClick: true,
});

const styles = computed(() => buttonVariants({ variant: props.variant, size: props.size }));
const rootClass = computed(() => styles.value.root({ className: attrs.class as string }));
const contentClass = computed(() => styles.value.content());
const loadingClass = computed(() => styles.value.loadingIndicator());

const hasIconInset = computed(
  () => FRAMELESS_VARIANTS.has(props.variant) && ICON_SIZES.has(props.size),
);
const hasLabelInset = computed(
  () => props.variant === "ghost" && ["xs", "sm", "md"].includes(props.size),
);
const rootAttrs = computed(() => ({
  disabled: nativeDisabled.value ? true : undefined,
  type: type.value,
  role: role.value,
  tabindex: tabindex.value,
  "aria-disabled": props.loading ? true : ariaDisabled.value,
  "data-slot": "button",
  "data-icon-inset": hasIconInset.value ? "" : undefined,
  "data-label-inset": hasLabelInset.value ? "" : undefined,
  "data-loading": props.loading && !props.disabled ? "true" : undefined,
  "data-focusable-when-disabled": isFocusableWhenDisabled.value ? "" : undefined,
  ...forwardedAttrs.value,
  class: rootClass.value,
}));
</script>

<template>
  <ButtonAsChild
    v-if="asChild"
    v-bind="rootAttrs"
    :loading="loading"
    :loading-label="loadingLabel"
    :loading-class="loadingClass"
    :content-class="contentClass"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @pointerdown="onPointerdown"
    @mousedown="onMousedown"
  >
    <slot />
  </ButtonAsChild>
  <Primitive
    v-else
    :as="as"
    v-bind="rootAttrs"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @pointerdown="onPointerdown"
    @mousedown="onMousedown"
  >
    <ButtonContent
      :loading="loading"
      :loading-label="loadingLabel"
      :loading-class="loadingClass"
      :content-class="contentClass"
    >
      <slot />
    </ButtonContent>
  </Primitive>
</template>
