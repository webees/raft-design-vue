import type { BaseButtonProps } from "../../lib/button-interaction";

export interface FilterChipButtonProps extends BaseButtonProps {
  class?: string;
}

export interface FilterChipRemoveProps extends FilterChipButtonProps {
  label: string;
}
