<script setup lang="ts">
import { CollapsibleTrigger } from "reka-ui";
import { messageSystem } from "./system-message.variants";

defineOptions({ name: "RaftSystemMessageGroupDisclosure", inheritAttrs: false });

const attrs = useAttrs();
const rootClass = computed(() =>
  messageSystem().systemGroupDisclosure({ className: attrs.class as string }),
);
const buttonType = computed<"button" | "submit" | "reset">(
  () => (attrs.type as "button" | "submit" | "reset" | undefined) ?? "button",
);
</script>

<template>
  <CollapsibleTrigger
    v-bind="{ ...attrs, class: undefined }"
    :type="buttonType"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'system-message-group-disclosure'"
    :class="rootClass"
  >
    <slot />
  </CollapsibleTrigger>
</template>
