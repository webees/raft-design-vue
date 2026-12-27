<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";
import { cn, type ClassValue } from "../../lib/cn";
import { PRESENCE_COLOR, type Presence } from "../../lib/presence";
import { primitivePartAttrs } from "../../lib/primitive-part";
import {
  STATUS_SIZE_CLASSES,
  STATUS_VARIANT_COLORS,
  type StatusStyleProps,
} from "../../lib/status-props";

defineOptions({ name: "RaftStatus", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    StatusStyleProps & {
      presence?: Presence;
      as?: string | Component;
      asChild?: boolean;
    }
  >(),
  { size: "md", variant: "default", as: "span", asChild: false },
);

const attrs = useAttrs();
const color = computed(() =>
  props.presence ? PRESENCE_COLOR[props.presence] : STATUS_VARIANT_COLORS[props.variant],
);

const rootClass = computed(() =>
  cn(
    "relative inline-block shrink-0 bg-(--status-color) rounded-[2px] border-[1.5px] border-sticker-ink",
    STATUS_SIZE_CLASSES[props.size],
    color.value,
    attrs.class as ClassValue,
  ),
);

const rootAttrs = computed(() =>
  primitivePartAttrs(attrs, "status", {
    "data-variant": props.variant,
    "data-size": props.size,
    "data-presence": props.presence,
  }),
);
</script>

<template>
  <Primitive
    :as="props.as"
    :as-child="props.asChild"
    v-bind="rootAttrs"
    :class="rootClass"
  >
    <slot />
  </Primitive>
</template>
