<script setup lang="ts">
import { messageEmbed } from "./message-embed.variants";

defineOptions({ name: "RaftMessageEmbed", inheritAttrs: false });

const props = withDefaults(defineProps<{ interactive?: boolean; size?: "item" | "content" }>(), {
  interactive: false,
});

const attrs = useAttrs();
const rootClass = computed(() =>
  messageEmbed({ size: props.size }).root({ className: attrs.class as string }),
);
const interactiveAttr = computed(
  () =>
    (attrs["data-interactive"] as string | undefined) ?? (props.interactive ? "true" : undefined),
);
</script>

<template>
  <div
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-embed'"
    :data-interactive="interactiveAttr"
    :class="rootClass"
  >
    <slot />
  </div>
</template>
