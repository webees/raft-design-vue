<script setup lang="ts">
import { SliderTrack } from "reka-ui";

import { useScrubberContext } from "./scrubber-context";
import { scrubber } from "./scrubber.recipe";

defineOptions({ name: "RaftScrubberControl", inheritAttrs: false });

const attrs = useAttrs();
const context = useScrubberContext("ScrubberControl");
const controlClass = computed(() => scrubber().control({ className: attrs.class as string }));
</script>

<template>
  <div
    data-slot="scrubber-control"
    :class="controlClass"
    v-bind="{ ...attrs, class: undefined }"
    :data-disabled="context.disabled.value ? '' : undefined"
  >
    <SliderTrack data-slot="scrubber-track" :class="scrubber().track()">
      <slot />
    </SliderTrack>
  </div>
</template>
