import { injectFieldRootContext } from "reka-ui";
import {
  computed,
  inject,
  onBeforeUnmount,
  provide,
  toValue,
  useAttrs,
  watch,
  type InjectionKey,
  type MaybeRefOrGetter,
} from "vue";

import type { ClassValue } from "../../lib/cn";

interface FieldAttrs extends Record<string, unknown> {
  class?: ClassValue;
}

export interface FieldContext {
  controlId: string;
  descriptionId?: string;
  errorId?: string;
  disabled: boolean;
  invalid: boolean;
  size: "sm" | "md";
  registerControlId?(id: string | undefined): void;
  registerDescriptionId?(id: string | undefined): void;
  registerErrorId?(id: string | undefined): void;
}

interface FieldRootContext {
  disabled: { readonly value: boolean };
  invalid: { readonly value: boolean };
  validity: { readonly value: { readonly valid: boolean | null } };
  errors: { readonly value: string[] };
}

const FIELD_CONTEXT: InjectionKey<FieldContext> = Symbol("raft-field");

export function provideFieldContext(context: FieldContext) {
  provide(FIELD_CONTEXT, context);
}

export function useFieldContext(): FieldContext | undefined {
  return inject(FIELD_CONTEXT, undefined);
}

export function useFieldState(id: () => string | undefined) {
  const attrs = useAttrs() as FieldAttrs;
  const context = useFieldContext();
  const field = injectFieldRootContext(null) as FieldRootContext | null;
  const explicitId = computed(id);
  return { attrs, context, field, explicitId };
}

export function useFieldPartId(
  id: MaybeRefOrGetter<string | undefined>,
  register?: (id: string | undefined) => void,
) {
  watch(
    () => toValue(id),
    (value) => register?.(value),
    { immediate: true },
  );
  onBeforeUnmount(() => register?.(undefined));
}
