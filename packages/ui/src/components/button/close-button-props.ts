import type { ButtonSize, ButtonVariant } from "./button.variants";

export interface CloseButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  ariaLabel?: string;
  asChild?: boolean;
}
