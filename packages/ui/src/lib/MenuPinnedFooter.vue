<script setup lang="ts">
import { computed, type Component } from "vue";

import { cn } from "./cn";
import { usePinnedFooterHost } from "./menu-scroll-context";

defineOptions({ name: "RaftMenuPinnedFooter", inheritAttrs: false });

const props = defineProps<{
  slotPrefix: string;
  separator: Component;
  footerClass?: string;
  separatorClass?: string;
}>();

const attrs = useAttrs();
const host = usePinnedFooterHost();
const target = computed(() => host?.value ?? null);
const inMenu = host !== undefined;
const classes = computed(() => cn(props.footerClass, attrs.class as string | undefined));
</script>

<template>
  <Teleport v-if="!inMenu || target" :to="target ?? 'body'" :disabled="!target">
    <div
      :data-slot="`${props.slotPrefix}-pinned-footer`"
      v-bind="{ ...attrs, class: undefined }"
      :class="classes"
    >
      <component :is="props.separator" :class="props.separatorClass" />
      <slot />
    </div>
  </Teleport>
</template>
