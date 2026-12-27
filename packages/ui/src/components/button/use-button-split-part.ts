import { computed, onBeforeUnmount, watch, watchEffect, type Component, type PropType } from "vue";

import { BUTTON_SPLIT_STICKERS, useButtonSplit } from "./button-split-context";
import type { ButtonSplitSize, ButtonSplitVariant } from "./button-split.recipe";

/** Props shared by both halves of a split button. */
export const BUTTON_SPLIT_PART_PROPS = {
  variant: { type: String as PropType<ButtonSplitVariant>, default: "default" },
  size: { type: String as PropType<ButtonSplitSize>, default: "md" },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  as: { type: [String, Object] as PropType<string | Component>, default: undefined },
  asChild: { type: Boolean, default: false },
  nativeButton: { type: Boolean, default: undefined },
  focusableWhenDisabled: { type: Boolean, default: false },
  type: {
    type: String as PropType<"button" | "submit" | "reset">,
    default: undefined,
  },
  loadingLabel: { type: String, default: undefined },
};

interface ButtonSplitPartProps {
  variant: ButtonSplitVariant;
  size: ButtonSplitSize;
  disabled: boolean;
  loading: boolean;
  as?: string | Component;
  asChild?: boolean;
  nativeButton?: boolean;
  focusableWhenDisabled?: boolean;
  type?: "button" | "submit" | "reset";
  loadingLabel?: string;
}

/** Disabled state and sticker registration shared by both halves of a split button. */
export function useButtonSplitPart(props: ButtonSplitPartProps, trackSize = false) {
  const group = useButtonSplit();
  const isDisabled = computed(() => props.disabled || group.disabled.value);
  const isStickerVariant = computed(() => BUTTON_SPLIT_STICKERS.has(props.variant));
  const isSticker = computed(() => isStickerVariant.value && !isDisabled.value && !props.loading);

  if (trackSize) watch(() => props.size, group.setSize, { immediate: true });

  let release: (() => void) | undefined;
  watchEffect(() => {
    const active = isSticker.value;
    release?.();
    release = active ? group.registerStickerPart() : undefined;
  });
  onBeforeUnmount(() => release?.());

  return { isDisabled, isSticker, isStickerVariant };
}
