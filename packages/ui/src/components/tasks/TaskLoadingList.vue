<script setup lang="ts">
import { taskLoading } from "./task-loading.variants";

defineOptions({ name: "RaftTaskLoadingList", inheritAttrs: false });
const attrs = useAttrs();
const rootClass = computed(() => taskLoading().list({ className: attrs.class as string }));
const slotName = computed(() => (attrs["data-slot"] as string | undefined) ?? "task-loading-list");
const ariaBusy = computed<"true" | "false">(() =>
  attrs["aria-busy"] === false || attrs["aria-busy"] === "false" ? "false" : "true",
);
</script>

<template>
  <div
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="slotName"
    :aria-busy="ariaBusy"
    :class="rootClass"
  >
    <slot />
  </div>
</template>
