<script setup lang="ts">
import { ToastAction } from "reka-ui";

import Spinner from "../spinner/Spinner.vue";
import { toastAction as toastActionStyles } from "./toast.recipe";
import { TOAST_ITEM_CONTEXT_KEY } from "./toast-context";
import ToastNode from "./ToastNode";

defineOptions({ name: "RaftToastAction", inheritAttrs: false });

const props = defineProps<{
  class?: string;
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  altText?: string;
}>();

const attrs = useAttrs();
const item = inject(TOAST_ITEM_CONTEXT_KEY, null);

const actionProps = computed(() => item?.toast.value.actionProps);
const classes = computed(() => toastActionStyles().root({ class: props.class }));
const resolvedAltText = computed(
  () => props.altText ?? actionProps.value?.altText ?? actionProps.value?.label,
);
const label = computed(() => actionProps.value?.label);
const loadingLabel = computed(() => props.loadingLabel ?? "Loading");
const ariaDisabled = computed(
  () =>
    (attrs["aria-disabled"] as string | boolean | undefined) ??
    (props.loading ? "true" : undefined),
);
const dataLoading = computed(
  () => (attrs["data-loading"] as string | undefined) ?? (props.loading ? "true" : undefined),
);
</script>

<template>
  <ToastAction
    v-bind="attrs"
    :alt-text="resolvedAltText"
    :disabled="disabled || loading"
    :aria-disabled="ariaDisabled"
    :data-loading="dataLoading"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'toast-action'"
    :class="classes"
  >
    <span
      v-if="loading"
      data-slot="toast-action-loading-indicator"
      :class="toastActionStyles().loadingIndicator()"
    >
      <Spinner :label="loadingLabel" />
    </span>
    <span
      data-slot="toast-action-content"
      :data-loading="loading ? 'true' : undefined"
      :class="toastActionStyles().content()"
    >
      <slot>
        <ToastNode v-if="label !== undefined" :node="label" />
      </slot>
    </span>
  </ToastAction>
</template>
