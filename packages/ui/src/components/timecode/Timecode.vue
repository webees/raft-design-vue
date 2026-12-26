<script setup lang="ts">
import type { Component } from "vue";
import { Primitive } from "reka-ui";

import type { TimecodePrecision } from "./format-timecode";
import { provideTimecodePrecision } from "./timecode-context";
import { timecode } from "./timecode.recipe";

defineOptions({ name: "RaftTimecode", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ precision?: TimecodePrecision; as?: string | Component; asChild?: boolean }>(),
  { precision: "milliseconds", as: "span", asChild: false },
);
const attrs = useAttrs();
provideTimecodePrecision(() => props.precision);
const rootClass = computed(() => timecode().root({ className: attrs.class as string }));
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string) ?? 'timecode'"
    :class="rootClass"
  >
    <slot />
  </Primitive>
</template>
