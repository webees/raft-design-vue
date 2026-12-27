import type { CSSProperties, VNodeChild } from "vue";

export type ComboboxSelectValue = string | number;
export type ComboboxSelectSelection<Multiple extends boolean | undefined = false> =
  Multiple extends true ? ComboboxSelectValue[] : ComboboxSelectValue | null;

export interface ComboboxSelectOption {
  value: ComboboxSelectValue;
  label: string;
  disabled?: boolean;
}

export interface ComboboxSelectGroup<Option = ComboboxSelectOption> {
  type: "group";
  key: string | number;
  label: VNodeChild;
  children: readonly Option[];
}

export interface ComboboxSelectMessages {
  clear: string;
  toggle: string;
  selected: string;
  chipDescription: string;
  inputDescription: string;
  remove: (label: string) => string;
}

export type ComboboxSelectProps<
  Option = ComboboxSelectOption,
  Multiple extends boolean | undefined = false,
> = {
  options: readonly (Option | ComboboxSelectGroup<Option>)[];
  multiple?: boolean;
  modelValue?: ComboboxSelectSelection<Multiple>;
  value?: ComboboxSelectSelection<Multiple>;
  defaultValue?: ComboboxSelectSelection<Multiple>;
  labelField?: keyof Option;
  valueField?: keyof Option;
  disabledField?: keyof Option;
  fallbackOption?: (value: ComboboxSelectValue) => Option;
  filterable?: boolean;
  filter?: false | ((query: string, option: Option) => boolean);
  remote?: boolean;
  onSearch?: (query: string) => void;
  onOpenChange?: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onInputValueChange?: (value: string) => void;
  onValueChange?: (
    value: ComboboxSelectSelection<Multiple>,
    option: Multiple extends true ? (Option | undefined)[] : Option | undefined | null,
  ) => void;
  loading?: boolean;
  create?: boolean;
  creatable?: boolean;
  onCreate?: (query: string) => Option | null;
  clearable?: boolean;
  showArrow?: boolean;
  clearFilterAfterSelect?: boolean;
  onClear?: () => void;
  maxTagCount?: number;
  size?: "sm" | "md" | "lg";
  status?: "error" | "warning";
  placeholder?: string;
  renderLabel?: (option: Option) => VNodeChild;
  renderOption?: (option: Option, info: { selected: boolean }) => VNodeChild;
  renderTag?: (option: Option) => VNodeChild;
  renderCreateLabel?: (query: string) => VNodeChild;
  emptyContent?: VNodeChild;
  loadingContent?: VNodeChild;
  messages?: Partial<ComboboxSelectMessages>;
  listMaxHeight?: number | string;
  className?: string;
  style?: CSSProperties;
  id?: string;
  name?: string;
  form?: string;
  required?: boolean;
  autoComplete?: string;
  disabled?: boolean;
  readonly?: boolean;
  readOnly?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  inputValue?: string;
  defaultInputValue?: string;
  autoHighlight?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  inputProps?: {
    title?: string;
    autoComplete?: string;
    name?: string;
    form?: string;
    required?: boolean;
    class?: string;
    style?: CSSProperties;
  };
  portalProps?: { container?: Element | string | null };
  positionerProps?: {
    side?: "top" | "bottom" | "left" | "right";
    sideOffset?: number;
    [key: string]: unknown;
  };
  popupProps?: { class?: string; style?: CSSProperties };
};
