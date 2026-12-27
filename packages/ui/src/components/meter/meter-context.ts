import type { ComputedRef, InjectionKey } from "vue";
import type { MeterLevel, MeterSize } from "./meter.variants";

export interface MeterContextValue {
  level: MeterLevel;
  percentage: number;
  registerLabelId: (id: string) => () => void;
  size: MeterSize;
  valueText: string;
}

export const meterContextKey: InjectionKey<ComputedRef<MeterContextValue>> = Symbol("raft-meter");
