import { inject, provide, type InjectionKey, type Ref } from "vue";
import type { FilterField, FilterMenuMessages, FilterMenuValue } from "./filter-menu";

export type FilterMenuSheetState = {
  open: boolean;
  field: string | null;
  fromChip: boolean;
  returnTo: HTMLElement | null;
};

export type FilterMenuContext = {
  fields: readonly FilterField[];
  getValue: () => FilterMenuValue;
  applied: () => readonly FilterField[];
  messages: FilterMenuMessages;
  toggle: (field: FilterField, option: string) => void;
  clear: (field: FilterField) => void;
  clearAll: () => void;
  phone: () => boolean;
  buttonRef: Ref<HTMLElement | null>;
  sheet: FilterMenuSheetState;
  openSheet: (field: string | null, fromChip: boolean, returnTo: HTMLElement | null) => void;
};

const filterMenuKey: InjectionKey<FilterMenuContext> = Symbol("raft-filter-menu");

export const provideFilterMenu = (context: FilterMenuContext) => provide(filterMenuKey, context);

export const useFilterMenu = (part = "FilterMenu") => {
  const context = inject(filterMenuKey, null);
  if (!context) throw new Error(`${part} must be used inside FilterMenu`);
  return context;
};
