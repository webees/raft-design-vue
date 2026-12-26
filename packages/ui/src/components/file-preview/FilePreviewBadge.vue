<script setup lang="ts">
import { Primitive } from "reka-ui";
import { filePreview } from "./file-preview.variants";

defineOptions({ name: "RaftFilePreviewBadge", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ placement?: "corner" | "inline"; as?: string; asChild?: boolean }>(),
  { placement: "corner", as: "span", asChild: false },
);
const attrs = useAttrs();
const badgeClass = computed(() =>
  filePreview({ placement: props.placement }).badge({ className: attrs.class as string }),
);
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    v-bind="{ ...attrs, class: undefined }"
    :class="badgeClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'file-preview-badge'"
  >
    <slot />
  </Primitive>
</template>
