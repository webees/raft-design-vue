import { inject, provide, type ComputedRef, type InjectionKey } from "vue";

export interface ScrubberContextValue {
  max: ComputedRef<number>;
  value: ComputedRef<number>;
  disabled: ComputedRef<boolean>;
  keyStep: ComputedRef<number>;
  largeKeyStep: ComputedRef<number>;
  seek: (value: number) => void;
}

const key: InjectionKey<ScrubberContextValue> = Symbol("scrubber");

export function provideScrubber(context: ScrubberContextValue) {
  provide(key, context);
}

export function useScrubberContext(part: string) {
  const context = inject(key);
  if (!context) throw new Error(`${part} must be placed inside a Scrubber.`);
  return context;
}

export function clampTime(value: number, max: number) {
  return Math.min(Math.max(value, 0), max);
}

/** Where a time sits along the bar, as a CSS percentage. */
export function scrubberPosition(value: number, max: number) {
  return `${max > 0 ? (clampTime(value, max) / max) * 100 : 0}%`;
}
