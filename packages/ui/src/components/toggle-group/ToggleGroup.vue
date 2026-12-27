<script setup lang="ts">
import { ToggleGroupRoot } from "reka-ui";
import { toggleGroup } from "./toggle-group.variants";

defineOptions({ name: "RaftToggleGroup", inheritAttrs: false });

withDefaults(
  defineProps<{
    orientation?: "horizontal" | "vertical";
  }>(),
  { orientation: "horizontal" },
);

const attrs = useAttrs();
const rootClass = computed(() => toggleGroup().root({ className: attrs.class as string }));
</script>

<template>
  <ToggleGroupRoot
    :orientation="orientation"
    data-slot="toggle-group"
    :data-orientation="orientation"
    :class="rootClass"
    v-bind="{ ...attrs, class: undefined }"
  >
    <slot />
  </ToggleGroupRoot>
</template>
