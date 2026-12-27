<script setup lang="ts">
import BaseButtonPart from "../../lib/BaseButtonPart.vue";
import type { BaseButtonProps } from "../../lib/button-interaction";
import { cn } from "../../lib/cn";
import { kbdButton } from "./kbd-button.variants";

defineOptions({ name: "RaftKbdButton" });

const props = withDefaults(
  defineProps<
    BaseButtonProps & {
      recording?: boolean;
      invalid?: boolean;
      class?: string;
    }
  >(),
  {
    recording: false,
    invalid: false,
    disabled: false,
    focusableWhenDisabled: false,
    nativeButton: undefined,
    type: undefined,
    as: undefined,
    asChild: false,
  },
);

const rootClass = computed(() => cn(kbdButton().root(), props.class));
const defaults = computed(() => ({
  "data-recording": props.recording ? "" : undefined,
  "data-invalid": props.invalid ? "" : undefined,
}));
</script>

<template>
  <BaseButtonPart
    :as="props.as"
    :as-child="props.asChild"
    :native-button="props.nativeButton"
    :disabled="props.disabled"
    :focusable-when-disabled="props.focusableWhenDisabled"
    :type="props.type"
    :defaults="defaults"
    data-slot="kbd-button"
    :class="rootClass"
  >
    <slot />
  </BaseButtonPart>
</template>
