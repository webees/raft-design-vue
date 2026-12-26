<script setup lang="ts">
import { DrawerOverlay, injectDrawerRootContext } from "reka-ui";

import { usePresenceStyle } from "../../lib/presence-style";
import { useStackedOnKind } from "../../lib/overlay-depth";
import { useDrawerPart } from "./drawer-context";

defineOptions({ name: "RaftDrawerOverlay", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const { attrs, recipe: variants } = useDrawerPart();
const stackedOn = useStackedOnKind();
const nested = computed(() => stackedOn.value === "dialog");
const classes = computed(() => variants.value.overlay({ class: props.class }));

const overlay = ref<Element | null>(null);
const root = injectDrawerRootContext(null);
usePresenceStyle(() => root?.open.value ?? false, overlay);
</script>

<template>
  <DrawerOverlay
    ref="overlay"
    v-bind="{ ...attrs, class: undefined }"
    data-slot="drawer-overlay"
    :data-nested="nested ? '' : undefined"
    :force-mount="nested"
    :class="classes"
  >
    <slot />
  </DrawerOverlay>
</template>
