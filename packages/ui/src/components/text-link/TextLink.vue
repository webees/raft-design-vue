<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";
import { buttonForwardedAttrs, useButtonInteraction } from "../../lib/button-interaction";
import { cn } from "../../lib/cn";
import { textLinkVariants, type TextLinkVariant } from "./text-link.variants";

defineOptions({ name: "RaftTextLink", inheritAttrs: false });

const touchHitArea = [
  "relative",
  "[button&]:pointer-coarse:after:absolute [button&]:pointer-coarse:after:top-1/2 [button&]:pointer-coarse:after:left-1/2 [button&]:pointer-coarse:after:-translate-1/2",
  "[button&]:pointer-coarse:after:size-full [button&]:pointer-coarse:after:min-h-11 [button&]:pointer-coarse:after:min-w-11",
];

const props = withDefaults(
  defineProps<{
    variant?: TextLinkVariant;
    nativeButton?: boolean;
    disabled?: boolean;
    as?: string | Component;
    asChild?: boolean;
  }>(),
  { nativeButton: true },
);

const attrs = useAttrs();
const forwardedAttrs = computed(() => buttonForwardedAttrs(attrs));
const buttonElement = computed(
  () => props.nativeButton && !props.asChild && (props.as === undefined || props.as === "button"),
);
const inlineDisabled = computed(() => !props.nativeButton && props.disabled);
const buttonType = computed(() => {
  const explicit = attrs.type;
  if (typeof explicit === "string") return explicit;
  return buttonElement.value ? "button" : undefined;
});
const rootClass = computed(() =>
  props.nativeButton
    ? textLinkVariants({
        variant: props.variant,
        className: cn(touchHitArea, attrs.class),
      })
    : textLinkVariants({
        variant: props.variant,
        inline: true,
        className: cn(attrs.class),
      }),
);

const { onClick, onKeydown, onKeyup, onPointerdown, onMousedown } = useButtonInteraction({
  attrs,
  disabled: inlineDisabled,
  nativeButton: () => props.nativeButton,
  stopImmediateOnDisabledClick: true,
});
</script>

<template>
  <Primitive
    :as="as ?? (nativeButton ? 'button' : 'span')"
    :as-child="asChild"
    v-bind="forwardedAttrs"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @pointerdown="onPointerdown"
    @mousedown="onMousedown"
    :type="buttonType"
    :disabled="nativeButton && props.disabled ? true : undefined"
    :role="nativeButton ? attrs.role : 'button'"
    :tabindex="nativeButton ? attrs.tabindex : inlineDisabled ? -1 : 0"
    :aria-disabled="inlineDisabled ? 'true' : attrs['aria-disabled']"
    :class="rootClass"
    :data-slot="nativeButton ? (attrs['data-slot'] ?? 'text-link') : 'text-link'"
  >
    <slot />
  </Primitive>
</template>
