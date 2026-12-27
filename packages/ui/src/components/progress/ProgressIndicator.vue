<script setup lang="ts">
import { Primitive } from "reka-ui";
import { normalizeStyle, type StyleValue } from "vue";

import { progress } from "./progress.recipe";
import { progressStateAttributes, useProgress } from "./progress-context";

defineOptions({ name: "RaftProgressIndicator", inheritAttrs: false });

const props = withDefaults(defineProps<{ as?: string; asChild?: boolean }>(), {
  as: "div",
  asChild: false,
});
const attrs = useAttrs();
const { status, percentage } = useProgress();
const { indicator } = progress();
const indicatorClass = computed(() => indicator({ className: attrs.class as string }));
const indicatorStyle = computed<StyleValue>(() => {
  const fill =
    percentage.value == null
      ? undefined
      : {
          insetInlineStart: 0,
          height: "inherit",
          width: `${percentage.value}%`,
        };
  const attrStyle = attrs.style as StyleValue;
  return fill == null && attrStyle == null ? undefined : normalizeStyle([fill, attrStyle]);
});
</script>

<template>
  <Primitive
    :as="props.as"
    :as-child="props.asChild"
    data-slot="progress-indicator"
    v-bind="{ ...progressStateAttributes(status), ...attrs, class: undefined, style: undefined }"
    :style="indicatorStyle"
    :class="indicatorClass"
  >
    <slot />
  </Primitive>
</template>
