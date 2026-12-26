<script lang="ts">
import type { Component } from "vue";
import {
  ArrowBigUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronUp,
  Command,
  CornerDownLeft,
  Delete,
  Option,
} from "lucide-vue-next";

import type { KbdKeyIcon } from "./kbd-keys";

const ICONS: Record<KbdKeyIcon, Component> = {
  "chevron-up": ChevronUp,
  option: Option,
  "arrow-big-up": ArrowBigUp,
  command: Command,
  "corner-down-left": CornerDownLeft,
  delete: Delete,
  "arrow-up": ArrowUp,
  "arrow-down": ArrowDown,
  "arrow-left": ArrowLeft,
  "arrow-right": ArrowRight,
};
</script>

<script setup lang="ts">
import { useKeyboardPlatform, type KeyboardPlatform } from "../../lib/use-platform";
import Kbd from "./Kbd.vue";
import { kbdShortcut, type KbdSize } from "./kbd.recipe";
import { KbdGroup } from "./parts";
import { resolveKbdKeys, type KbdKeyName } from "./kbd-keys";

defineOptions({ name: "RaftKbdShortcut", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    keys: readonly KbdKeyName[];
    size?: KbdSize;
    platform?: KeyboardPlatform;
    label?: string;
  }>(),
  { size: "sm" },
);
const attrs = useAttrs();
const detected = useKeyboardPlatform();
const platform = computed(() => props.platform ?? detected.value);
const resolved = computed(() =>
  resolveKbdKeys(props.keys, platform.value).map((key) => ({
    ...key,
    component: key.icon ? ICONS[key.icon] : undefined,
  })),
);
const slots = computed(() => kbdShortcut({ size: props.size }));
const rootClass = computed(() =>
  slots.value.root({ className: attrs.class as string | undefined }),
);
</script>

<template>
  <span
    v-bind="{ 'data-slot': 'kbd-shortcut', 'data-platform': platform, ...attrs, class: undefined }"
    :class="rootClass"
  >
    <KbdGroup aria-hidden="true">
      <Kbd
        v-for="(key, index) in resolved"
        :key="`${index}-${key.name}`"
        :size="size"
        :data-glyph="key.icon ? 'icon' : 'text'"
        :class="slots.cap()"
      >
        <component
          :is="key.component"
          v-if="key.component"
          data-slot="kbd-icon"
          aria-hidden="true"
          :class="slots.icon()"
        />
        <span
          v-else
          data-slot="kbd-text"
          :class="slots.text()"
        >
          {{ key.text }}
        </span>
      </Kbd>
    </KbdGroup>
    <span data-slot="kbd-shortcut-label" :class="slots.label()">
      {{ label ?? resolved.map((key) => key.label).join(" ") }}
    </span>
  </span>
</template>
