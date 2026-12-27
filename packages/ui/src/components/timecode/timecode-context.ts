import { inject, provide, type InjectionKey } from "vue";

import type { TimecodePrecision } from "./format-timecode";

interface TimecodePrecisionContext {
  precision: () => TimecodePrecision;
}

const key: InjectionKey<TimecodePrecisionContext> = Symbol("timecode-precision");

export function provideTimecodePrecision(precision: () => TimecodePrecision) {
  provide(key, { precision });
}

export function useTimecodePrecision() {
  return inject(key, { precision: () => "milliseconds" as TimecodePrecision });
}
