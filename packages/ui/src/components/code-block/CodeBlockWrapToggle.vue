<script setup lang="ts">
import { Toggle } from "reka-ui";

import { cn } from "../../lib/cn";
import { useCodeBlockContext } from "./code-block-context";
import { codeBlock } from "./code-block.variants";

defineOptions({ name: "RaftCodeBlockWrapToggle", inheritAttrs: false });
const props = defineProps<{
  as?: string;
  asChild?: boolean;
  disabled?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}>();
const attrs = useAttrs();
const context = useCodeBlockContext();
if (!context) throw new Error("CodeBlockWrapToggle must be used within CodeBlock.");
const longLines = computed(() => context.longLines.value);
const wrap = computed(() => context.wrap.value);
const { wrapToggle } = codeBlock();
const classes = computed(() => cn(wrapToggle(), attrs.class as string | undefined));

function change(pressed: boolean) {
  props.onPressedChange?.(pressed);
  context?.setWrap(pressed);
}
</script>

<template>
  <Toggle
    v-if="longLines"
    v-bind="{ ...$attrs, class: undefined }"
    :as="props.as ?? 'button'"
    :as-child="props.asChild"
    :disabled="props.disabled"
    :pressed="wrap"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'code-block-wrap-toggle'"
    :class="classes"
    @update:pressed="change"
  >
    <slot />
  </Toggle>
</template>
