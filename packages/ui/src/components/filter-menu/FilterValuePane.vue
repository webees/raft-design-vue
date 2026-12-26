<script setup lang="ts">
import { Check } from "lucide-vue-next";

import { cn } from "../../lib/cn";
import { ownerDocument } from "../../lib/owner-window";
import { combobox } from "../combobox/combobox.recipe";
import {
  filterChosenOf,
  filterComposing,
  filterMatchesText,
  filterOptionText,
  useFilterActiveRow,
  useFilterScrollActive,
  type FilterField,
} from "./filter-menu";
import { useFilterMenu } from "./filter-menu-context";
import { filterMenu } from "./filter-menu.recipe";
import FilterMenuListBox from "./FilterMenuListBox.vue";
import FilterMenuRow from "./FilterMenuRow.vue";
import FilterMenuSearchRow from "./FilterMenuSearchRow.vue";

defineOptions({ name: "RaftFilterValuePane" });

const props = withDefaults(
  defineProps<{
    field: FilterField;
    inSheet?: boolean;
    class?: string;
    onBack?: () => void;
  }>(),
  { inSheet: false },
);

const context = useFilterMenu("FilterValuePane");
const styles = filterMenu();
const listStyles = combobox();
const query = ref("");
const baseId = useId();
const listId = `${baseId}-list`;
const rootEl = ref<HTMLElement | null>(null);
const searchRef = ref<{ focus: () => void } | null>(null);
const listRef = ref<{ el: HTMLElement | null; focus: () => void } | null>(null);

const chosen = computed(() => filterChosenOf(context.getValue(), props.field));
const rows = computed(() => {
  const text = query.value.trim();
  if (!props.field.search || !text) return props.field.options;
  return props.field.options.filter((option) => filterMatchesText(filterOptionText(option), text));
});
const { active, setActive, move } = useFilterActiveRow(
  () => rows.value.length,
  props.inSheet ? -1 : 0,
);
const activeId = computed(() =>
  active.value >= 0 && rows.value[active.value] ? `${baseId}-option-${active.value}` : undefined,
);
const paneClass = computed(() => cn(styles.pane(), props.class));

watch(query, () => {
  active.value = rows.value.length ? (query.value.trim() || !props.inSheet ? 0 : -1) : -1;
});
watch(
  () => props.field.key,
  () => {
    query.value = "";
    active.value = props.inSheet ? -1 : rows.value.length ? 0 : -1;
  },
);
useFilterScrollActive(activeId, () => listRef.value?.el ?? null);

const onQuery = (next: string) => {
  query.value = next;
};
const pick = (index: number) => {
  const option = rows.value[index];
  if (!option) return;
  if (!props.inSheet) setActive(index);
  context.toggle(props.field, option.value);
};
const onHover = (index: number, pointerType: string) => {
  if (pointerType === "mouse") setActive(index);
};
const handleKey = (event: KeyboardEvent, inSearch: boolean) => {
  if (filterComposing(event)) return;
  const row = active.value >= 0 ? rows.value[active.value] : undefined;
  switch (event.key) {
    case "ArrowDown":
    case "ArrowUp":
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
      return;
    case "Home":
    case "End":
      if (inSearch) return;
      event.preventDefault();
      setActive(event.key === "Home" ? 0 : rows.value.length - 1);
      return;
    case "Enter":
      if (!row) return;
      event.preventDefault();
      context.toggle(props.field, row.value);
      return;
    case " ":
      if (inSearch || !row) return;
      event.preventDefault();
      context.toggle(props.field, row.value);
      return;
    case "ArrowLeft":
      if (!props.onBack || (inSearch && query.value !== "")) return;
      event.preventDefault();
      props.onBack();
      return;
    case "Escape":
      if (!props.onBack) return;
      event.preventDefault();
      event.stopPropagation();
      props.onBack();
  }
};

defineExpose({
  focus: () => (props.field.search ? searchRef.value : listRef.value)?.focus(),
  containsFocus: () => rootEl.value?.contains(ownerDocument(rootEl.value).activeElement) ?? false,
});
</script>

<template>
  <div ref="rootEl" data-slot="filter-menu-values" :class="paneClass">
    <FilterMenuSearchRow
      v-if="props.field.search"
      ref="searchRef"
      :model-value="query"
      :label="props.field.search.label"
      :placeholder="props.field.search.placeholder"
      :list-id="listId"
      :active-id="activeId"
      @update:model-value="onQuery"
      @keydown="handleKey($event, true)"
    />
    <FilterMenuListBox
      ref="listRef"
      :id="listId"
      :ariaLabel="props.field.label"
      :aria-multiselectable="props.field.single ? undefined : true"
      :tabbable="!props.field.search"
      :active-id="props.field.search ? undefined : activeId"
      @keydown="handleKey($event, false)"
    >
      <FilterMenuRow
        v-for="(option, index) in rows"
        :id="`${baseId}-option-${index}`"
        :key="option.value"
        data-slot="filter-menu-option"
        :selected="chosen.includes(option.value)"
        :highlighted="index === active"
        :in-sheet="props.inSheet"
        @pick="pick(index)"
        @hover="onHover(index, $event)"
      >
        <template v-if="option.leading" #leading>
          <component :is="() => option.leading" />
        </template>
        {{ option.label }}
        <template v-if="chosen.includes(option.value)" #trailing>
          <span :class="listStyles.itemIndicator()">
            <Check aria-hidden="true" :class="styles.check()" />
          </span>
        </template>
      </FilterMenuRow>
    </FilterMenuListBox>
    <div
      v-if="props.field.search && rows.length === 0"
      data-slot="filter-menu-empty"
      :class="listStyles.empty()"
    >
      {{ props.field.search.emptyLabel }}
    </div>
  </div>
</template>
