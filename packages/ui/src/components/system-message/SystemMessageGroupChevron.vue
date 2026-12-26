<script setup lang="ts">
import { ChevronRight } from "lucide-vue-next";
import { messageSystem } from "./system-message.variants";

defineOptions({ name: "RaftSystemMessageGroupChevron", inheritAttrs: false });

const attrs = useAttrs();
const rootClass = computed(() =>
  messageSystem().systemGroupChevron({ className: attrs.class as string }),
);
const ariaHidden = computed<"true" | "false" | boolean>(
  () => (attrs["aria-hidden"] as "true" | "false" | boolean | undefined) ?? "true",
);
</script>

<template>
  <ChevronRight
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'system-message-group-chevron'"
    :aria-hidden="ariaHidden"
    :class="rootClass"
  />
</template>
