<script setup lang="ts">
import { Primitive } from "reka-ui";

import { cn } from "../../lib/cn";
import { primitivePartAttrs, type PrimitivePartProps } from "../../lib/primitive-part";
import { inboxItemDensityKey, inboxItemDisabledKey } from "./inbox-item-context";
import { inboxItemRecipe } from "./inbox-item.recipe";

defineOptions({ name: "RaftInboxItem", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    {
      density?: "compact";
      active?: boolean;
      disabled?: boolean;
    } & PrimitivePartProps
  >(),
  { active: false, disabled: false, as: "div", asChild: false },
);

const attrs = useAttrs();
const density = computed(() => (props.density === "compact" ? "compact" : undefined));
provide(inboxItemDensityKey, density);
provide(
  inboxItemDisabledKey,
  computed(() => props.disabled),
);
const rootClass = computed(() =>
  inboxItemRecipe({ density: density.value }).item({
    class: cn("group/inbox-item", attrs.class as string | undefined),
  }),
);
const rootAttrs = computed(() =>
  primitivePartAttrs(attrs, "inbox-item", {
    ...(props.asChild ? { as: props.as, asChild: true } : {}),
    "data-density": density.value,
    "data-active": props.active ? "true" : void 0,
    "data-disabled": props.disabled ? "true" : void 0,
    "aria-disabled": props.disabled ? "true" : void 0,
  }),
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
