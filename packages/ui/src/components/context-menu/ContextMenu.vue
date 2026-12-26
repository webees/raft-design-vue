<script setup lang="ts">
import { ContextMenuRoot } from "reka-ui";
import type { DisclosureProps } from "../../lib/disclosure-props";
import { DISCLOSURE_DEFAULTS, useDisclosureRoot } from "../../lib/use-disclosure-state";
import { provideContextMenuPoint } from "./context-menu-point";

defineOptions({ name: "RaftContextMenu", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    DisclosureProps & {
      modal?: boolean;
      dir?: "ltr" | "rtl";
      /** How long a touch press holds before the menu opens on its own; a large value leaves it to the trigger. */
      pressOpenDelay?: number;
    }
  >(),
  {
    ...DISCLOSURE_DEFAULTS,
    modal: true,
    dir: undefined,
  },
);
const emit = defineEmits<{ "update:open": [value: boolean] }>();
const { open: currentOpen, update: updateOpen } = useDisclosureRoot(props, emit);
const attrs = useAttrs();
provideContextMenuPoint(ref(null));
</script>

<template>
  <ContextMenuRoot
    v-bind="attrs"
    :open="currentOpen"
    :modal="modal"
    :dir="dir"
    :press-open-delay="pressOpenDelay"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'context-menu'"
    @update:open="updateOpen"
  >
    <slot />
  </ContextMenuRoot>
</template>
