<script setup lang="ts">
import { tv } from "../../lib/tv";

defineOptions({ name: "RaftComposerRoot", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const composerRoot = tv({ base: ["relative flex w-full flex-col", "gap-2"] });
const classes = computed(() => composerRoot({ className: props.class }));
</script>

<template>
  <form data-slot="composer-root" v-bind="attrs" :class="classes">
    <slot />
  </form>
</template>
