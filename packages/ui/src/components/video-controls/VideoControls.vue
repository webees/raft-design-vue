<script setup lang="ts">
import { Primitive } from "reka-ui";

import {
  provideVideoControlsPlacement,
  type VideoControlsPlacement,
} from "./video-controls-context";
import { videoControls as videoControlsRecipe } from "./video-controls.recipe";

defineOptions({ name: "RaftVideoControls", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ placement?: VideoControlsPlacement; as?: string; asChild?: boolean }>(),
  { placement: "docked", as: "div", asChild: false },
);
const attrs = useAttrs();
provideVideoControlsPlacement(() => props.placement);
const rootClass = computed(() =>
  videoControlsRecipe({ placement: props.placement }).root({ className: attrs.class as string }),
);
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    role="group"
    data-slot="video-controls"
    :data-placement="placement"
    :class="rootClass"
    v-bind="{ ...attrs, class: undefined }"
  >
    <slot />
  </Primitive>
</template>
