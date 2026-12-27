<script setup lang="ts">
import type { Component } from "vue";
import { Separator } from "reka-ui";
import { cn } from "../../lib/cn";
import { primitivePartAttrs } from "../../lib/primitive-part";
import { tv } from "../../lib/tv";

defineOptions({ name: "RaftSeparator", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    orientation?: "horizontal" | "vertical";
    decorative?: boolean;
    as?: string | Component;
  }>(),
  { orientation: "horizontal", decorative: false, as: "div" },
);
const attrs = useAttrs();
const slots = useSlots();

const separator = tv({
  slots: {
    root: ["shrink-0 bg-line-hairline"],
    labeledRoot: "grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 py-3",
    labeledLine: "h-px w-full shrink-0 bg-line-hairline",
    labeledContent: "min-w-0 font-sans text-footnote font-semibold text-foreground-hint",
  },
  variants: {
    orientation: {
      horizontal: { root: "h-px w-full" },
      vertical: { root: "w-px self-stretch" },
    },
  },
});

const styles = computed(() => separator({ orientation: props.orientation }));
const rootAttrs = computed(() => primitivePartAttrs(attrs, "separator"));
const hasLabel = computed(() => Boolean(slots.default));
</script>

<template>
  <Separator
    v-if="props.orientation === 'horizontal' && hasLabel"
    v-bind="rootAttrs"
    :as="props.as"
    :orientation="props.orientation"
    :decorative="props.decorative"
    :class="styles.labeledRoot({ className: cn(attrs.class) })"
  >
    <span aria-hidden="true" :class="styles.labeledLine()" />
    <span data-slot="separator-content" :class="styles.labeledContent()">
      <slot />
    </span>
    <span aria-hidden="true" :class="styles.labeledLine()" />
  </Separator>
  <Separator
    v-else
    v-bind="rootAttrs"
    :as="props.as"
    :orientation="props.orientation"
    :decorative="props.decorative"
    :class="styles.root({ className: cn(attrs.class) })"
  />
</template>
