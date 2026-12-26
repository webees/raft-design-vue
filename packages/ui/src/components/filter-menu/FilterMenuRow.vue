<script setup lang="ts">
import { cn } from "../../lib/cn";
import { isHTMLElement } from "../../lib/owner-window";
import { combobox } from "../combobox/combobox.recipe";
import { filterMenu } from "./filter-menu.recipe";

defineOptions({ name: "RaftFilterMenuRow" });

const props = withDefaults(
  defineProps<{
    id: string;
    dataSlot: "filter-menu-field" | "filter-menu-option";
    selected?: boolean;
    highlighted?: boolean;
    expanded?: boolean;
    inSheet?: boolean;
  }>(),
  { selected: false, highlighted: false, expanded: false, inSheet: false },
);
const emit = defineEmits<{
  pick: [];
  hover: [pointerType: string];
  leave: [];
}>();

const rowEl = ref<HTMLElement | null>(null);
const styles = filterMenu();
const listStyles = combobox();
const classes = computed(() => cn(listStyles.item(), props.inSheet && styles.sheetOption()));
const setRow = (element: unknown) => {
  rowEl.value = isHTMLElement(element) ? element : null;
};

defineExpose({ el: rowEl });
</script>

<template>
  <div
    :ref="setRow"
    :id="props.id"
    role="option"
    :aria-selected="props.selected"
    :data-slot="props.dataSlot"
    :data-selected="props.selected ? '' : undefined"
    :data-highlighted="props.highlighted || props.expanded ? '' : undefined"
    :data-popup-open="props.expanded ? '' : undefined"
    :class="classes"
    @mousedown.prevent
    @click="emit('pick')"
    @pointermove="emit('hover', $event.pointerType)"
    @pointerleave="emit('leave')"
  >
    <span v-if="$slots.leading" aria-hidden="true" :class="styles.rowLead()">
      <slot name="leading" />
    </span>
    <span :class="styles.rowText()"><slot /></span>
    <slot name="trailing" />
  </div>
</template>
