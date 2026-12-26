<script setup lang="ts">
import Button from "../button/Button.vue";
import type { ButtonSize } from "../button";
import { composer } from "./composer.recipe";

defineOptions({ name: "RaftComposerSubmit", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ class?: string; size?: ButtonSize; type?: "button" | "submit" | "reset" }>(),
  { type: "submit" },
);

const attrs = useAttrs();
const classes = computed(() =>
  composer({ icon: props.size?.startsWith("icon") ?? false }).submit({
    class: props.class,
  }),
);
</script>

<template>
  <Button
    data-slot="composer-submit"
    v-bind="attrs"
    :class="classes"
    :size="props.size"
    :type="props.type"
    variant="accent"
  >
    <slot />
  </Button>
</template>
