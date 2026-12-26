<script setup lang="ts">
import { cn } from "../../lib/cn";
import { primitivePartAttrs } from "../../lib/primitive-part";
import { kbdButton } from "./kbd-button.variants";

defineOptions({ name: "RaftKbdButtonCaret", inheritAttrs: false });

const attrs = useAttrs();
const caretClass = computed(() => cn(kbdButton().caret(), attrs.class as string | undefined));
const rootAttrs = computed(() =>
  primitivePartAttrs(attrs, "kbd-button-caret", { "aria-hidden": "true" }),
);
</script>

<template>
  <span v-bind="rootAttrs" :class="caretClass" />
</template>
