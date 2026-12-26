<script setup lang="ts">
import { cn } from "../../lib/cn";
import { primitivePartAttrs } from "../../lib/primitive-part";
import { skeletonVariants, type SkeletonVariant } from "./skeleton.variants";

defineOptions({ name: "RaftSkeleton", inheritAttrs: false });

const props = withDefaults(defineProps<{ variant?: SkeletonVariant }>(), { variant: "block" });
const attrs = useAttrs();

const rootClass = computed(() =>
  skeletonVariants({ variant: props.variant }).root({ className: cn(attrs.class) }),
);
const rootAttrs = computed(() =>
  primitivePartAttrs(attrs, "skeleton", {
    "aria-hidden": "true",
    "data-variant": props.variant,
  }),
);
</script>

<template>
  <div v-bind="rootAttrs" :class="rootClass" />
</template>
