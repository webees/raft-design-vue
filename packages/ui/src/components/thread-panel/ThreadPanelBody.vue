<script setup lang="ts">
import { asChildProps } from "../../lib/part-props";
import { PanelBody } from "../panel";

defineOptions({ name: "RaftThreadPanelBody", inheritAttrs: false });

defineProps(asChildProps());
const attrs = useAttrs();
const rootClass = computed(() => (attrs.class as string | undefined) ?? "");
</script>

<template>
  <PanelBody
    :as="as"
    :as-child="asChild"
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'thread-panel-body'"
    :class="rootClass"
  >
    <slot />
  </PanelBody>
</template>
