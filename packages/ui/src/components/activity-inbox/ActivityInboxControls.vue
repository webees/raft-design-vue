<script setup lang="ts">
import { activityInboxToolbar } from "./activity-inbox.recipes";

defineOptions({ name: "RaftActivityInboxControls", inheritAttrs: false });

const attrs = useAttrs();
const rootClass = computed(() =>
  activityInboxToolbar().controls({ class: attrs.class as string | undefined }),
);
</script>

<template>
  <div
    data-slot="activity-inbox-controls"
    :class="rootClass"
    v-bind="{ ...attrs, class: undefined }"
  >
    <slot />
  </div>
</template>
