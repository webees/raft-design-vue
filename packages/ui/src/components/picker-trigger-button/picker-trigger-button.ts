import type { HTMLAttributes } from "vue";
import type { BaseButtonProps } from "../../lib/button-interaction";

type DataAttributes = {
  [key: `data-${string}`]: unknown;
};

export interface PickerTriggerButtonProps extends HTMLAttributes, DataAttributes, BaseButtonProps {
  hasValue?: boolean;
  invalid?: boolean;
  class?: string;
}
