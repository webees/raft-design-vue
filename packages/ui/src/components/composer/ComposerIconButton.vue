<script setup lang="ts">
import Button from "../button/Button.vue";
import { composer } from "./composer.recipe";

defineOptions({ name: "RaftComposerIconButton", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const classes = computed(() => composer().iconButton({ class: props.class }));
</script>

<template>
  <Button
    data-slot="composer-icon-button"
    type="button"
    size="icon-md"
    variant="ghost"
    v-bind="attrs"
    :class="classes"
  >
    <slot />
  </Button>
</template>
