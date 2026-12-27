<script setup lang="ts">
import { Primitive } from "reka-ui";

import { cn } from "../../lib/cn";
import { primitivePartAttrs, type PrimitivePartProps } from "../../lib/primitive-part";
import { inboxItemRecipe } from "./inbox-item.recipe";

defineOptions({ name: "RaftInboxItemListHeading", inheritAttrs: false });

const props = withDefaults(defineProps<PrimitivePartProps>(), { as: "h3", asChild: false });
const attrs = useAttrs();
const rootClass = computed(() =>
  inboxItemRecipe().itemListHeading({
    class: cn(props.class, attrs.class as string | undefined),
  }),
);
const rootAttrs = computed(() =>
  primitivePartAttrs(
    attrs,
    "inbox-item-list-heading",
    props.asChild ? { as: props.as, asChild: true } : {},
  ),
);
</script>

<template>
  <component
    :is="props.asChild ? Primitive : props.as"
    v-bind="rootAttrs"
    :class="rootClass"
  >
    <slot />
  </component>
</template>
