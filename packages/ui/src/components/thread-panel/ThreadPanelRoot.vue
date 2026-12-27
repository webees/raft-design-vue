<script setup lang="ts">
import { asChildProps } from "../../lib/part-props";
import { Panel } from "../panel";
import { threadPanel } from "./thread-panel.variants";

defineOptions({ name: "RaftThreadPanelRoot", inheritAttrs: false });

defineProps(asChildProps("section"));
const attrs = useAttrs();
const rootClass = computed(() => threadPanel().root({ className: attrs.class as string }));
</script>

<template>
  <Panel
    edge="attached"
    :as="as"
    :as-child="asChild"
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'thread-panel-root'"
    :class="rootClass"
  >
    <slot />
  </Panel>
</template>
