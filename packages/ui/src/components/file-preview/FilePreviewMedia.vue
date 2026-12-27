<script setup lang="ts">
import { Primitive } from "reka-ui";
import { filePreview } from "./file-preview.variants";

defineOptions({ name: "RaftFilePreviewMedia", inheritAttrs: false });
withDefaults(defineProps<{ as?: string; asChild?: boolean }>(), {
  as: "span",
  asChild: false,
});

const attrs = useAttrs();
const mediaClass = computed(() => filePreview().media({ className: attrs.class as string }));
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    v-bind="{ ...attrs, class: undefined }"
    :aria-hidden="(attrs['aria-hidden'] as boolean | 'true' | 'false' | undefined) ?? true"
    :class="mediaClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'file-preview-media'"
  >
    <slot />
  </Primitive>
</template>
