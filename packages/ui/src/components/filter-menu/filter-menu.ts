import { nextTick, ref, watch, type ComputedRef, type VNodeChild } from "vue";

export type FilterOption = {
  value: string;
  label: string;
  leading?: VNodeChild;
  searchText?: string;
};

export type FilterField = {
  key: string;
  label: string;
  icon?: VNodeChild;
  options: readonly FilterOption[];
  single?: boolean;
  search?: { label: string; placeholder: string; emptyLabel: string };
};

export type FilterMenuValue = Readonly<Record<string, readonly string[]>>;

export type FilterMenuMessages = {
  button: string;
  buttonApplied: (count: number) => string;
  search: { label: string; placeholder: string };
  noMatch: (query: string) => string;
  match: (field: string, option: string) => string;
  chosen: (count: number) => string;
  chip: (field: string, options: readonly string[]) => string;
  removeChip: (field: string) => string;
  clearAll: string;
  chips: string;
  back: string;
  done: string;
};

export type FilterMenuProps = {
  fields: readonly FilterField[];
  value: FilterMenuValue;
  onValueChange: (value: FilterMenuValue) => void;
  messages: FilterMenuMessages;
};

export type FilterMenuButtonProps = {
  class?: string;
  labelOrder?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export type FilterMenuChipsProps = { class?: string };

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();

export const filterMatchesText = (text: string, query: string) =>
  fold(text).includes(fold(query.trim()));

export const filterOptionText = (option: FilterOption) => option.searchText ?? option.label;
export const filterChosenOf = (value: FilterMenuValue, field: FilterField) =>
  value[field.key] ?? [];
export const filterChosenLabels = (value: FilterMenuValue, field: FilterField) => {
  const chosen = filterChosenOf(value, field);
  return field.options
    .filter((option) => chosen.includes(option.value))
    .map((option) => option.label);
};
export const filterComposing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229;
const filterScrollActiveIntoView = (
  list: HTMLElement | null,
  id: string | undefined,
  ownerDocument: Document | undefined = list?.ownerDocument,
) => {
  if (!id || !list || !ownerDocument) return;
  const active = ownerDocument.getElementById(id);
  if (active && list.contains(active)) active.scrollIntoView?.({ block: "nearest" });
};

/** Arrow-key highlight shared by the field list and a field's values. */
export function useFilterActiveRow(count: () => number, initial: 0 | -1 = 0) {
  const active = ref<number>(initial);
  const setActive = (index: number) => {
    active.value = index;
  };
  const clamp = () => {
    const length = count();
    if (!length) active.value = -1;
    else if (active.value >= length) active.value = length - 1;
  };
  const move = (delta: number) => {
    const length = count();
    if (!length) return;
    active.value =
      active.value < 0 ? (delta > 0 ? 0 : length - 1) : (active.value + delta + length) % length;
  };
  watch(() => count(), clamp);
  return { active, setActive, move };
}

/** Keep the active option visible inside its scroll area. */
export function useFilterScrollActive(
  activeId: ComputedRef<string | undefined>,
  list: () => HTMLElement | null,
) {
  watch(activeId, (id) => {
    void nextTick(() => filterScrollActiveIntoView(list(), id));
  });
}
