<script setup lang="ts">
import type { ComponentPublicInstance } from "vue";
import { isHTMLElement } from "../../lib/owner-window";
import { dialog } from "./dialog.variants";
import { dialogSheet, dialogSheetHeadKey, useInDialogSheet } from "./dialog-sheet-context";
import { useDialogContext } from "./dialog-context";
import { DialogSheetHead } from "./DialogSheetHead";

defineOptions({ name: "RaftDialogHeader", inheritAttrs: false });

const props = withDefaults(defineProps<{ bar?: boolean }>(), { bar: false });
const attrs = useAttrs();
const ctx = useDialogContext();
const { sheet, inSheet } = useInDialogSheet();
provide(dialogSheetHeadKey, inSheet);
const commitSlot = sheet?.commitSlot ?? ref<HTMLElement | null>(null);
const setCommitSlot = (node: Element | ComponentPublicInstance | null) => {
  commitSlot.value = isHTMLElement(node) ? node : null;
};
const barRef = toRef(props, "bar");

const headerClass = computed(() =>
  inSheet.value
    ? dialogSheet().header({ className: attrs.class as string })
    : dialog({ bar: barRef.value || ctx.bar() }).header({ className: attrs.class as string }),
);
</script>

<template>
  <div
    v-bind="{ ...attrs, class: undefined }"
    :class="headerClass"
    data-slot="dialog-header"
    :data-sheet="inSheet ? '' : undefined"
  >
    <DialogSheetHead v-if="inSheet"><slot /></DialogSheetHead>
    <slot v-else />
    <div
      v-if="inSheet"
      :ref="setCommitSlot"
      :class="dialogSheet().commitSlot()"
      data-slot="dialog-commit-slot"
    />
  </div>
</template>
