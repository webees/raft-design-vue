<script setup lang="ts">
import Button from "../button/Button.vue";
import FilterChipRow from "../filter-chip/FilterChipRow.vue";
import type { FilterMenuChipsProps } from "./filter-menu";
import { useFilterMenu } from "./filter-menu-context";
import FilterMenuAppliedChip from "./FilterMenuAppliedChip.vue";

defineOptions({ name: "RaftFilterMenuChips", inheritAttrs: false });

const props = defineProps<FilterMenuChipsProps>();
const attrs = useAttrs();
const context = useFilterMenu("FilterMenuChips");
const triggers = new Map<string, HTMLElement>();
type PendingFocus =
  | { target: "button"; removed: readonly string[] }
  | { target: { field: string }; removed: readonly string[] };
const pendingFocus = ref<PendingFocus | null>(null);
const held = ref<string | null>(null);
const appliedKeys = computed(() => new Set(context.applied().map((field) => field.key)));
const chips = computed(() =>
  context.fields.filter((field) => field.key === held.value || appliedKeys.value.has(field.key)),
);
const keys = computed(() => chips.value.map((field) => field.key).join("\u0000"));

const onRemoved = (key: string) => {
  const index = chips.value.findIndex((field) => field.key === key);
  const next = chips.value[index + 1] ?? chips.value[index - 1];
  pendingFocus.value = {
    target: next ? { field: next.key } : "button",
    removed: [key],
  };
};
const registerTrigger = (key: string, element: HTMLElement | null) => {
  if (element) triggers.set(key, element);
  else triggers.delete(key);
};
const onChipOpenChange = (key: string, open: boolean, emptied: boolean) => {
  if (open) {
    held.value = key;
    return;
  }
  if (emptied) onRemoved(key);
  if (held.value === key) held.value = null;
};
const onClearAll = () => {
  pendingFocus.value = {
    target: "button",
    removed: chips.value.map((field) => field.key),
  };
  context.clearAll();
};
const clearAllEnd = computed(() =>
  h(
    Button,
    { variant: "ghost", size: "md", onClick: onClearAll },
    { default: () => context.messages.clearAll },
  ),
);

watch(
  keys,
  () => {
    const pending = pendingFocus.value;
    if (!pending) return;
    pendingFocus.value = null;
    const shown = keys.value ? keys.value.split("\u0000") : [];
    if (pending.removed.some((key) => shown.includes(key))) return;
    const element =
      pending.target === "button" ? context.buttonRef.value : triggers.get(pending.target.field);
    (element ?? context.buttonRef.value)?.focus();
  },
  { flush: "post" },
);
</script>

<template>
  <FilterChipRow
    v-if="chips.length > 0"
    :ariaLabel="context.messages.chips"
    data-slot="filter-menu-chips"
    v-bind="attrs"
    :class="props.class"
    :end="clearAllEnd"
  >
    <FilterMenuAppliedChip
      v-for="field in chips"
      :key="field.key"
      :field="field"
      :register-trigger="(element) => registerTrigger(field.key, element)"
      :on-removed="() => onRemoved(field.key)"
      :on-open-change="(open, emptied) => onChipOpenChange(field.key, open, emptied)"
    />
  </FilterChipRow>
</template>
