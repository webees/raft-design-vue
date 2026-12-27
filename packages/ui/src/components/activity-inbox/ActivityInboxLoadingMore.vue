<script setup lang="ts">
import { activityInboxShell } from "./activity-inbox.recipes";

defineOptions({ name: "RaftActivityInboxLoadingMore", inheritAttrs: false });

const attrs = useAttrs();
const rootClass = computed(() =>
  activityInboxShell().loadingMore({ class: attrs.class as string | undefined }),
);
</script>

<template>
  <div
    data-slot="activity-inbox-loading-more"
    :class="rootClass"
    v-bind="{ ...attrs, class: undefined }"
  >
    <slot />
  </div>
</template>
