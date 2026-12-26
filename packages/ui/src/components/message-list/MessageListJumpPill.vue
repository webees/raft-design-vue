<script setup lang="ts">
import { Primitive } from "reka-ui";
import { computed } from "vue";

import { omitAttrs } from "../../lib/attrs";
import { callHandlers } from "../../lib/call-handlers";
import { Spinner } from "../spinner";
import { buttonVariants } from "../button";

defineOptions({ name: "RaftMessageListJumpPill", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    loading?: boolean;
    loadingLabel?: string;
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
    as?: string;
    asChild?: boolean;
  }>(),
  {
    loading: false,
    loadingLabel: "Loading",
    disabled: false,
    focusableWhenDisabled: false,
    asChild: false,
  },
);

const attrs = useAttrs();
const recipe = buttonVariants({ variant: "outline", size: "md" });
const busy = computed(() => props.loading && !props.disabled);
const nativeButton = computed(
  () => !props.asChild && (props.as ?? "button").toLowerCase() === "button",
);
const nativeDisabled = computed(
  () => props.disabled && !props.focusableWhenDisabled && nativeButton.value,
);
const forcedAriaDisabled = computed(
  () => props.loading || (props.disabled && (!nativeButton.value || props.focusableWhenDisabled)),
);
const rootAttrs = computed(() => omitAttrs(attrs, "class", "onClick"));
const rootClass = computed(() => recipe.root({ class: attrs.class as string | undefined }));
const ariaDisabled = computed(() =>
  forcedAriaDisabled.value ? "true" : (attrs["aria-disabled"] as string | undefined),
);
const buttonType = computed<"button" | "submit" | "reset" | undefined>(() => {
  const explicit = attrs.type as "button" | "submit" | "reset" | undefined;
  if (explicit) return explicit;
  return (props.as ?? "button") === "button" && !props.asChild ? "button" : undefined;
});

function onClick(event: MouseEvent) {
  if (props.loading || props.disabled) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  callHandlers(attrs.onClick, event);
}
</script>

<template>
  <Primitive
    :as="as ?? 'button'"
    :as-child="asChild"
    v-bind="rootAttrs"
    @click="onClick"
    data-slot="message-list-jump-pill"
    :type="buttonType"
    :class="rootClass"
    :data-loading="busy ? 'true' : undefined"
    :disabled="nativeDisabled || undefined"
    :aria-disabled="ariaDisabled"
  >
    <span
      v-if="loading"
      data-slot="message-list-jump-pill-loading-indicator"
      :class="recipe.loadingIndicator()"
    >
      <Spinner :aria-label="loadingLabel" />
    </span>
    <span
      data-slot="message-list-jump-pill-content"
      :data-loading="loading ? 'true' : undefined"
      :class="recipe.content()"
    >
      <slot />
    </span>
  </Primitive>
</template>
