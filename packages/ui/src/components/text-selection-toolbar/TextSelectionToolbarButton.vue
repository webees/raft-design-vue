<script setup lang="ts">
import { ToolbarButton } from "reka-ui";
import { omitAttrs } from "../../lib/attrs";
import { textSelectionToolbar } from "./text-selection-toolbar.variants";

defineOptions({ name: "RaftTextSelectionToolbarButton", inheritAttrs: false });

const attrs = useAttrs();
const rootClass = computed(() =>
  textSelectionToolbar().button({ className: attrs.class as string }),
);
const rootAttrs = computed(() => omitAttrs(attrs, "class", "type", "data-slot"));
const buttonType = computed<"button" | "reset" | "submit">(
  () => (attrs.type as "button" | "reset" | "submit" | undefined) ?? "button",
);
</script>

<template>
  <ToolbarButton
    as-child
    v-bind="rootAttrs"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'text-selection-toolbar-button'"
    :class="rootClass"
  >
    <button :type="buttonType">
      <slot />
    </button>
  </ToolbarButton>
</template>
