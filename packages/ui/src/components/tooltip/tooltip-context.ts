import { inject, provide, type InjectionKey } from "vue";

export interface TooltipRootControls {
  isOpen(): boolean;
  isDisabled(): boolean;
  open(): void;
  close(): void;
  permitClose(): void;
  setNoClickClose(disabled: boolean): void;
  registerTrigger(element: Element): () => void;
}

const TooltipRootKey: InjectionKey<TooltipRootControls> = Symbol("RaftTooltipRoot");
const InsideTooltipTriggerKey: InjectionKey<boolean> = Symbol("RaftInsideTooltipTrigger");

export function provideTooltipRootControls(controls: TooltipRootControls) {
  provide(TooltipRootKey, controls);
}

export function useTooltipRootControls() {
  return inject(TooltipRootKey, null);
}

export function provideInsideTooltipTrigger() {
  provide(InsideTooltipTriggerKey, true);
}

export function useInsideTooltipTrigger() {
  return inject(InsideTooltipTriggerKey, false);
}
