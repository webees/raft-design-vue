<script setup lang="ts">
import { defineComponent, type VNodeChild } from "vue";

import { messageForwardedBundle } from "./message-forwarded-bundle.recipes";
import { useForwardedBundleFold } from "./message-forwarded-bundle-fold";

defineOptions({ name: "RaftMessageForwardedBundleFooterAction", inheritAttrs: false });

const props = withDefaults(defineProps<{ expandedContent?: VNodeChild }>(), {
  expandedContent: undefined,
});
const fold = useForwardedBundleFold();
const attrs = useAttrs();
const expanded = computed(() => Boolean(fold?.auto && !fold.collapsed));
const rootClass = computed(() =>
  messageForwardedBundle().footerAction({ class: attrs.class as string | undefined }),
);
const ExpandedContent = defineComponent({
  name: "RaftMessageForwardedBundleExpandedContent",
  props: { node: { type: null, default: undefined } },
  setup: (nodeProps) => () => nodeProps.node as VNodeChild,
});

function onClick(event: MouseEvent) {
  if (!event.defaultPrevented) fold?.toggle();
}
</script>

<template>
  <button
    type="button"
    data-slot="message-forwarded-bundle-footer-action"
    :aria-expanded="fold?.auto ? expanded : undefined"
    v-bind="{ ...attrs, class: undefined }"
    :class="rootClass"
    @click="onClick"
  >
    <template v-if="expanded && props.expandedContent !== undefined">
      <ExpandedContent :node="props.expandedContent" />
    </template>
    <template v-else-if="expanded">
      <slot name="expanded" />
    </template>
    <slot v-else />
  </button>
</template>
