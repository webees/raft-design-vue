<script setup lang="ts">
import { ToastRoot, useToastManager, type ToastObject as RekaToastObject } from "reka-ui";

import { usePresenceStyle } from "../../lib/presence-style";
import { toast as toastStyles } from "./toast.recipe";
import type { ToastIntent, ToastObject } from "./toast";
import {
  TOAST_ITEM_CONTEXT_KEY,
  TOAST_PLACEMENT_KEY,
  TOAST_PROVIDER_CONFIG_KEY,
  getSwipeDirection,
  type ToastLayout,
} from "./toast-context";

defineOptions({ name: "RaftToastRoot", inheritAttrs: false });

const emit = defineEmits<{ "update:open": [open: boolean] }>();

const props = withDefaults(
  defineProps<{
    toast: ToastObject;
    layout?: ToastLayout;
    swipeDirection?: "up" | "down" | "left" | "right";
    class?: string;
  }>(),
  {
    layout: "stacked",
  },
);

const root = ref<Element | null>(null);
usePresenceStyle(() => props.toast.open, root);

const attrs = useAttrs();
const config = inject(TOAST_PROVIDER_CONFIG_KEY, null);
const viewportPlacement = inject(TOAST_PLACEMENT_KEY, null);
const manager = useToastManager();
const rekaToast = computed(() => props.toast as unknown as RekaToastObject);

const intent = computed<ToastIntent>(() => {
  const value = props.toast.data?.intent;
  return value === "success" || value === "warning" || value === "error" ? value : "info";
});

const placement = computed(
  () => viewportPlacement?.value ?? config?.placement.value ?? "bottom-center",
);
const limited = computed(() => {
  const limit = config?.limit.value ?? 1;
  return (
    manager.toasts.value.findIndex(
      (toast) => toast.id === props.toast.id && toast.open !== false,
    ) >= limit
  );
});
const classes = computed(() => toastStyles({ layout: props.layout }).root({ class: props.class }));

provide(TOAST_ITEM_CONTEXT_KEY, {
  toast: computed(() => props.toast),
  intent,
});

watch(
  limited,
  (limited) => {
    if (limited && props.toast.open) manager.close(props.toast.id);
  },
  { immediate: true },
);
</script>

<template>
  <ToastRoot
    ref="root"
    v-bind="attrs"
    :toast="rekaToast"
    :swipe-direction="swipeDirection ?? getSwipeDirection(placement)"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'toast'"
    :data-toast-type="(attrs['data-toast-type'] as string | undefined) ?? intent"
    :class="classes"
    @update:open="(open: boolean) => emit('update:open', open)"
  >
    <slot />
  </ToastRoot>
</template>
