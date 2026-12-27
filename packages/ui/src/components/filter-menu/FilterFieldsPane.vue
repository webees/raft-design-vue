<script setup lang="ts">
import { Check, ChevronRight } from "lucide-vue-next";

import { ownerWindow } from "../../lib/owner-window";
import { combobox } from "../combobox/combobox.recipe";
import DropdownMenuItemCount from "../dropdown-menu/DropdownMenuItemCount.vue";
import { Popover } from "../popover/Popover";
import PopoverContent from "../popover/PopoverContent.vue";
import {
  filterChosenOf,
  filterComposing,
  filterMatchesText,
  filterOptionText,
  useFilterActiveRow,
  useFilterScrollActive,
  type FilterField,
  type FilterOption,
} from "./filter-menu";
import { useFilterMenu } from "./filter-menu-context";
import { filterMenu } from "./filter-menu.recipe";
import FilterMenuListBox from "./FilterMenuListBox.vue";
import FilterMenuRow from "./FilterMenuRow.vue";
import FilterMenuSearchRow from "./FilterMenuSearchRow.vue";
import FilterValuePane from "./FilterValuePane.vue";

defineOptions({ name: "RaftFilterFieldsPane" });

const props = defineProps<{ onClose?: () => void }>();

type FieldRow = { kind: "field"; key: string; field: FilterField };
type OptionRow = { kind: "option"; key: string; field: FilterField; option: FilterOption };
type Row = FieldRow | OptionRow;
type OpenField = { key: string; by: "hover" | "pointer" | "keyboard"; anchor: HTMLElement };

const HOVER_OPEN_DELAY = 100;
const context = useFilterMenu("FilterFieldsPane");
const styles = filterMenu();
const listStyles = combobox();
const query = ref("");
const open = shallowRef<OpenField | null>(null);
const baseId = useId();
const listId = `${baseId}-list`;
const searchRef = ref<{ focus: () => void } | null>(null);
const listRef = ref<{ el: HTMLElement | null } | null>(null);
const valuesRef = ref<{ focus: () => void; containsFocus: () => boolean } | null>(null);
const rowRefs = new Map<string, HTMLElement>();
let hoverTimer: ReturnType<typeof setTimeout> | undefined;

const rows = computed<Row[]>(() => {
  const text = query.value.trim();
  if (!text) return context.fields.map((field) => ({ kind: "field", key: field.key, field }));
  return context.fields.flatMap((field) =>
    field.options
      .filter(
        (option) =>
          filterMatchesText(filterOptionText(option), text) ||
          filterMatchesText(`${field.label} ${filterOptionText(option)}`, text),
      )
      .map((option) => ({
        kind: "option" as const,
        key: JSON.stringify([field.key, option.value]),
        field,
        option,
      })),
  );
});
const { active, setActive, move } = useFilterActiveRow(() => rows.value.length);
const activeRow = computed(() => (active.value >= 0 ? rows.value[active.value] : undefined));
const activeId = computed(() => (activeRow.value ? `${baseId}-row-${active.value}` : undefined));
const valuesSide = computed<"left" | "right">(() => {
  const anchor = open.value?.anchor;
  const view = anchor ? ownerWindow(anchor) : null;
  if (!anchor || !view) return "right";
  return view.getComputedStyle(anchor).direction === "rtl" ? "left" : "right";
});
const openField = computed(() =>
  open.value ? context.fields.find((field) => field.key === open.value?.key) : undefined,
);
const rowId = (index: number) => `${baseId}-row-${index}`;

const setFieldRow = (key: string, target: unknown) => {
  const element = (target as { el?: HTMLElement | null } | null)?.el ?? null;
  if (element) rowRefs.set(key, element);
  else rowRefs.delete(key);
};
const clearHover = () => {
  if (hoverTimer !== undefined) clearTimeout(hoverTimer);
  hoverTimer = undefined;
};
const openFieldValues = (key: string, by: OpenField["by"]) => {
  clearHover();
  const anchor = rowRefs.get(key);
  if (!anchor) return;
  if (by === "hover" && valuesRef.value?.containsFocus()) searchRef.value?.focus();
  open.value = { key, by, anchor };
};
const back = () => {
  open.value = null;
  searchRef.value?.focus();
};

const onQuery = (next: string) => {
  query.value = next;
  active.value = rows.value.length ? 0 : -1;
  open.value = null;
};
const pick = (index: number, by: OpenField["by"]) => {
  const row = rows.value[index];
  if (!row) return;
  setActive(index);
  if (row.kind === "field") openFieldValues(row.field.key, by);
  else context.toggle(row.field, row.option.value);
};
const hover = (index: number, pointerType: string) => {
  const row = rows.value[index];
  setActive(index);
  if (row?.kind !== "field" || pointerType !== "mouse" || open.value?.key === row.field.key) return;
  clearHover();
  hoverTimer = setTimeout(() => openFieldValues(row.field.key, "hover"), HOVER_OPEN_DELAY);
};
const leave = () => clearHover();

const onSearchKeydown = (event: KeyboardEvent) => {
  if (filterComposing(event)) return;
  clearHover();
  switch (event.key) {
    case "ArrowDown":
    case "ArrowUp":
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
      return;
    case "Enter":
      if (active.value < 0) return;
      event.preventDefault();
      pick(active.value, "keyboard");
      return;
    case "ArrowRight": {
      const input = event.target as HTMLInputElement;
      if (activeRow.value?.kind !== "field" || input.selectionStart !== input.value.length) return;
      event.preventDefault();
      openFieldValues(activeRow.value.field.key, "keyboard");
      return;
    }
    case "Escape":
      event.preventDefault();
      event.stopPropagation();
      clearHover();
      if (open.value) {
        open.value = null;
        return;
      }
      props.onClose?.();
  }
};
const onValuesOpenChange = (next: boolean) => {
  if (!next) open.value = null;
};

useFilterScrollActive(activeId, () => listRef.value?.el ?? null);
watch(
  open,
  (next) => {
    if (!next || next.by === "hover") return;
    nextTick(() => valuesRef.value?.focus());
  },
  { flush: "post" },
);
onBeforeUnmount(clearHover);

defineExpose({ focus: () => searchRef.value?.focus() });
</script>

<template>
  <FilterMenuSearchRow
    ref="searchRef"
    :model-value="query"
    :label="context.messages.search.label"
    :placeholder="context.messages.search.placeholder"
    :list-id="listId"
    :active-id="activeId"
    @update:model-value="onQuery"
    @keydown="onSearchKeydown"
  />
  <FilterMenuListBox
    ref="listRef"
    :id="listId"
    :ariaLabel="context.messages.button"
    :multiselectable="rows.some((row) => row.kind === 'option' && !row.field.single)"
  >
    <FilterMenuRow
      v-for="(row, index) in rows"
      :id="rowId(index)"
      :key="row.key"
      :ref="
        (target) => {
          if (row.kind === 'field') setFieldRow(row.field.key, target);
        }
      "
      :data-slot="row.kind === 'field' ? 'filter-menu-field' : 'filter-menu-option'"
      :selected="row.kind === 'option' && filterChosenOf(context.getValue(), row.field).includes(row.option.value)"
      :highlighted="index === active"
      :expanded="row.kind === 'field' && open?.key === row.field.key"
      @pick="pick(index, 'pointer')"
      @hover="hover(index, $event)"
      @leave="leave"
    >
      <template v-if="row.field.icon" #leading>
        <component :is="() => row.field.icon" />
      </template>
      <template v-if="row.kind === 'field'">
        {{ row.field.label }}
        <span class="sr-only">
          {{ context.messages.chosen(filterChosenOf(context.getValue(), row.field).length) }}
        </span>
      </template>
      <template v-else>
        {{ context.messages.match(row.field.label, row.option.label) }}
      </template>
      <template #trailing>
        <template v-if="row.kind === 'field'">
          <DropdownMenuItemCount
            v-if="filterChosenOf(context.getValue(), row.field).length > 0"
            aria-hidden="true"
          >
            {{ filterChosenOf(context.getValue(), row.field).length }}
          </DropdownMenuItemCount>
          <ChevronRight aria-hidden="true" :class="styles.chevron()" />
        </template>
        <template v-else-if="filterChosenOf(context.getValue(), row.field).includes(row.option.value)">
          <span :class="listStyles.itemIndicator()">
            <Check aria-hidden="true" :class="styles.check()" />
          </span>
        </template>
      </template>
    </FilterMenuRow>
  </FilterMenuListBox>
  <div
    v-if="query.trim() && rows.length === 0"
    data-slot="filter-menu-empty"
    :class="listStyles.empty()"
  >
    {{ context.messages.noMatch(query.trim()) }}
  </div>
  <Popover
    v-if="open && openField"
    :open="true"
    @update:open="onValuesOpenChange"
  >
    <PopoverContent
      :anchor="open.anchor"
      :side="valuesSide"
      :side-offset="4"
      :align-offset="-4"
      :avoid-collisions="true"
      :initial-focus="
        open.by === 'hover'
          ? false
          : () => {
              valuesRef?.focus();
              return false;
            }
      "
      :final-focus="false"
      :class="styles.valuesPopup()"
      data-slot="filter-menu-values-popup"
    >
      <FilterValuePane ref="valuesRef" :key="openField.key" :field="openField" :on-back="back" />
    </PopoverContent>
  </Popover>
</template>
