<script setup lang="ts">
import { ToastViewport } from "reka-ui";

import { toast as toastStyles } from "./toast.recipe";
import {
  TOAST_PLACEMENT_KEY,
  TOAST_PROVIDER_CONFIG_KEY,
  type ToastPlacement,
  type ToastStrategy,
} from "./toast-context";

defineOptions({ name: "RaftToastViewport", inheritAttrs: false });

const props = defineProps<{
  placement?: ToastPlacement;
  strategy?: ToastStrategy;
  class?: string;
}>();

const attrs = useAttrs();
const config = inject(TOAST_PROVIDER_CONFIG_KEY, null);
const placement = computed(() => props.placement ?? config?.placement.value ?? "bottom-center");
const strategy = computed(() => props.strategy ?? config?.strategy.value ?? "fixed");
provide(TOAST_PLACEMENT_KEY, placement);
const classes = computed(() =>
  toastStyles({ placement: placement.value, strategy: strategy.value }).viewport({
    class: props.class,
  }),
);
</script>

<template>
  <ToastViewport
    v-bind="attrs"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'toast-viewport'"
    :data-toast-placement="(attrs['data-toast-placement'] as string | undefined) ?? placement"
    :data-toast-strategy="(attrs['data-toast-strategy'] as string | undefined) ?? strategy"
    :class="classes"
  >
    <slot />
  </ToastViewport>
</template>
