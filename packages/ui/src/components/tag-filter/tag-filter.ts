import type { VNodeChild } from "vue";

/** A group of the list (`groups`): its heading, if any, and its values. */
export type ComboboxTagFilterGroup<Value extends string = string> = {
  label?: string;
  items: readonly Value[];
};

type ComboboxTagFilterItemsProps<Value extends string> =
  | { items: readonly Value[]; groups?: never }
  | { groups: readonly ComboboxTagFilterGroup<Value>[]; items?: never };

export type ComboboxTagFilterProps<Value extends string = string> =
  ComboboxTagFilterItemsProps<Value> & {
    name: string;
    icon?: VNodeChild;
    value: Value[];
    onValueChange: (value: Value[]) => void;
    labelOf: (value: Value) => string;
    searchTextOf?: (value: Value) => string;
    disabled?: boolean;
    tagLabelOf?: (value: Value) => string;
    renderItem?: (value: Value) => VNodeChild;
    maxTagCount?: "responsive" | number | "none";
    clearable?: boolean;
    search?: { label: string; placeholder: string };
    clearLabel: string;
    valueLabel: (labels: readonly string[]) => string;
    clearFilterLabel: string;
    removeLabel: (label: string) => string;
    emptyLabel?: string;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    tagsOrder?: number;
    labelOrder?: number;
    className?: string;
    popupClassName?: string;
    testId?: string;
  };

export type TagFilterProps = {
  name: string;
  wrap?: boolean;
  className?: string;
};

export type TagFilterTriggerProps = {
  valueLabel?: string;
  className?: string;
};

export type TagFilterTagProps = {
  value?: string;
  removeLabel: string;
  title?: string;
  className?: string;
};

export type TagFilterMoreProps = {
  count: number;
  className?: string;
};

export type TagFilterClearProps = {
  className?: string;
};

/**
 * How many tags fit (`maxTagCount="responsive"`): the widths of the tags in
 * order, the room the group has, and what else it holds (the name, `+N`, the
 * clear ×, the gaps). Folds tags into +N before the name is cut, and always
 * keeps one tag.
 */
export function fitTagCount({
  tags,
  room,
  fixed,
  more,
  gap,
}: {
  tags: readonly number[];
  room: number;
  fixed: number;
  more: number;
  gap: number;
}): number {
  if (tags.length === 0) return 0;
  const total = (k: number) =>
    fixed +
    tags.slice(0, k).reduce((sum, w) => sum + w + gap, 0) +
    (k < tags.length ? more + gap : 0);
  for (let k = tags.length; k > 1; k -= 1) {
    if (total(k) <= room) return k;
  }
  return 1;
}

/**
 * The icon that stays once the name gives way: an svg or img straight in the
 * trigger's content, never the chevron (in its own span) or a tag's ×.
 */
export const TRIGGER_ICON =
  "[data-slot=tag-filter-trigger] > svg, [data-slot=tag-filter-trigger] > img";
