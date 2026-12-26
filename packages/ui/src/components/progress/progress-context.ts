import { computed, inject, provide, type ComputedRef } from "vue";

export type ProgressStatus = "indeterminate" | "progressing" | "complete";

interface ProgressContext {
  status: ComputedRef<ProgressStatus | undefined>;
  percentage: ComputedRef<number | null>;
  formattedValue: ComputedRef<string>;
  value: ComputedRef<number | null>;
  registerLabel: (id: string) => () => void;
}

export function progressStateAttributes(status?: ProgressStatus) {
  if (status == null) return {};
  return {
    "data-progressing": status === "progressing" ? "" : undefined,
    "data-complete": status === "complete" ? "" : undefined,
    "data-indeterminate": status === "indeterminate" ? "" : undefined,
  };
}

const key = Symbol("raft-progress");

export function provideProgress(context: ProgressContext) {
  provide(key, context);
}

export function useProgress(): ProgressContext {
  return inject(
    key,
    () => ({
      status: computed<ProgressStatus | undefined>(() => undefined),
      percentage: computed(() => null),
      formattedValue: computed(() => ""),
      value: computed(() => null),
      registerLabel: () => () => {},
    }),
    true,
  );
}
