<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";
import { cn, type ClassValue } from "../../lib/cn";
import { pane } from "./pane.recipe";

defineOptions({ name: "RaftPaneRoot", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ focused?: boolean; as?: string | Component; asChild?: boolean }>(),
  {
    focused: false,
    as: "div",
    asChild: false,
  },
);
const attrs = useAttrs();
const styles = pane();
const rootClass = computed(() => styles.root({ className: cn(attrs.class as ClassValue) }));
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string) ?? 'pane'"
    :data-focused="focused ? '' : undefined"
    :class="rootClass"
  >
    <slot />
  </Primitive>
</template>
