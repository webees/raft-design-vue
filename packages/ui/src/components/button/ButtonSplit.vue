<script setup lang="ts">
import { cn } from "../../lib/cn";
import { buttonSplit, type ButtonSplitSize } from "./button-split.recipe";
import { buttonSplitKey, type ButtonSplitContextValue } from "./button-split-context";

defineOptions({ name: "RaftButtonSplit", inheritAttrs: false });

const props = withDefaults(defineProps<{ disabled?: boolean }>(), { disabled: false });
const attrs = useAttrs();
let stickerCount = 0;
const stickerParts = ref(false);
const size = ref<ButtonSplitSize>("md");

function setStickerCount(next: number) {
  stickerCount = Math.max(0, next);
  stickerParts.value = stickerCount > 0;
}

const context: ButtonSplitContextValue = {
  disabled: computed(() => props.disabled),
  registerStickerPart: () => {
    setStickerCount(stickerCount + 1);
    return () => setStickerCount(stickerCount - 1);
  },
  setSize: (next) => (size.value = next),
};
provide(buttonSplitKey, context);

const rootClass = computed(() => cn(buttonSplit(), attrs.class as string | undefined));
</script>

<template>
  <div
    role="group"
    v-bind="{ ...attrs, class: undefined }"
    data-slot="button-split"
    :data-sticker-edge="stickerParts ? '' : undefined"
    :data-size="size"
    :class="rootClass"
  >
    <slot />
  </div>
</template>
