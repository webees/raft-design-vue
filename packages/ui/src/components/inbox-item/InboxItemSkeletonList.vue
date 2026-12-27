<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";

import { omitAttrs } from "../../lib/attrs";
import InboxItemSkeleton from "./InboxItemSkeleton.vue";
import { inboxItemSkeleton } from "./inbox-item-skeleton.variants";
import type { InboxItemDensity } from "./index";

defineOptions({ name: "RaftInboxItemSkeletonList", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    density?: InboxItemDensity;
    as?: string | Component;
    asChild?: boolean;
    leading?: boolean;
    context?: boolean;
    line?: boolean;
    /** How many rows to show. About a screenful; ignored when there are children. */
    count?: number;
    /**
     * Milliseconds to wait before the rows appear, so a fast load doesn't
     * flash them (Feedback, "Empty, loading and failed"). The list is empty
     * until then. A list skeleton is only for a slow load, so it waits 1
     * second by default; pass `0` to show the rows at once.
     */
    delay?: number;
  }>(),
  {
    density: undefined,
    as: "div",
    asChild: false,
    leading: false,
    context: false,
    line: false,
    count: 6,
    delay: 1000,
  },
);

const attrs = useAttrs();
const slots = computed(() => inboxItemSkeleton());
const listClass = computed(() =>
  slots.value.list({ className: attrs.class as string | undefined }),
);
const listAttrs = computed(() => ({
  ...(props.asChild ? { as: props.as, asChild: true } : {}),
  "data-slot": "inbox-item-skeleton-list",
  "data-waiting": shown.value ? void 0 : "",
  ...omitAttrs(attrs, "class"),
}));

const passed = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

function schedule() {
  clearTimeout(timer);
  timer = props.delay > 0 ? setTimeout(() => (passed.value = true), props.delay) : undefined;
}

onMounted(schedule);
watch(() => props.delay, schedule);
const shown = computed(() => passed.value || props.delay <= 0);
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <component
    :is="props.asChild ? Primitive : props.as"
    v-bind="listAttrs"
    :class="listClass"
  >
    <template v-if="shown">
      <slot v-if="$slots.default" />
      <template v-else>
        <InboxItemSkeleton
          v-for="index in count"
          :key="index"
          :density="density"
          :leading="leading"
          :context="context"
          :line="line"
        />
      </template>
    </template>
  </component>
</template>
