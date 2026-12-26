<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";
import { cn } from "../../lib/cn";
import { cardVariants, type CardVariant } from "./card.variants";
import { provideCardVariant } from "./card-context";

defineOptions({ name: "RaftCard", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    variant?: CardVariant;
    as?: string | Component;
    asChild?: boolean;
  }>(),
  { variant: "default", as: "div", asChild: false },
);
const attrs = useAttrs();
const attrClass = computed(() => attrs.class);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

provideCardVariant(() => props.variant);

const rootClass = computed(() =>
  cardVariants({ variant: props.variant }).root({ className: cn(attrClass.value) }),
);
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    data-slot="card"
    :data-variant="variant"
    v-bind="restAttrs"
    :class="rootClass"
  >
    <slot />
  </Primitive>
</template>
