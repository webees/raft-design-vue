import { inject, provide, type InjectionKey, type Ref } from "vue";
import type { SelectChrome } from "./select.variants";

const SELECT_CHROME_KEY: InjectionKey<Ref<SelectChrome>> = Symbol("raft-select-chrome");
const SELECT_FIT_KEY: InjectionKey<Ref<boolean>> = Symbol("raft-select-fit");
const SELECT_ITEMS_KEY: InjectionKey<Ref<SelectItems | undefined>> = Symbol("raft-select-items");
const SELECT_ITEM_PARTS_KEY: InjectionKey<SelectItemParts> = Symbol("raft-select-item-parts");

export interface SelectItemParts {
  textId: Ref<string | undefined>;
  descriptionId: Ref<string | undefined>;
}

export function provideSelectItemParts(parts: SelectItemParts) {
  provide(SELECT_ITEM_PARTS_KEY, parts);
}

export function useSelectItemParts() {
  return inject(SELECT_ITEM_PARTS_KEY, undefined);
}

export type SelectItemLabel = string | number;
export interface SelectItemEntry {
  label?: SelectItemLabel;
  value?: string | number | bigint | Record<string, unknown>;
  items?: readonly SelectItemEntry[];
}
export type SelectItems = Record<string, SelectItemLabel> | readonly SelectItemEntry[];

export function provideSelectChrome(chrome: Ref<SelectChrome>) {
  provide(SELECT_CHROME_KEY, chrome);
}

export function useSelectChrome() {
  return inject(SELECT_CHROME_KEY, { value: "default" } as Ref<SelectChrome>);
}

export function provideSelectFit(fit: Ref<boolean>) {
  provide(SELECT_FIT_KEY, fit);
}

export function useSelectFit() {
  return inject(SELECT_FIT_KEY, { value: false } as Ref<boolean>);
}

export function provideSelectItems(items: Ref<SelectItems | undefined>) {
  provide(SELECT_ITEMS_KEY, items);
}

export function useSelectItems() {
  return inject(SELECT_ITEMS_KEY, { value: undefined } as Ref<SelectItems | undefined>);
}

/** The items flattened into value/label records for closed-trigger typeahead. */
export function selectItemEntries(items: SelectItems | undefined): SelectItemEntry[] {
  if (items == null) return [];
  if (!Array.isArray(items)) {
    return Object.entries(items).map(([value, label]) => ({ value, label }));
  }
  return items.flatMap((entry) => (Array.isArray(entry.items) ? [...entry.items] : [entry]));
}

/** Every label in `items`, groups flattened: what a `fit` trigger may show. */
export function selectItemLabels(items: SelectItems | undefined): SelectItemLabel[] {
  return selectItemEntries(items)
    .map((item) => item.label)
    .filter((label): label is SelectItemLabel => label != null);
}
