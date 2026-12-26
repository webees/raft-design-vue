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

const FIELD_CONTEXT: InjectionKey<FieldContext> = Symbol("raft-field");

export function provideFieldContext(context: FieldContext) {
  provide(FIELD_CONTEXT, context);
}

export function useFieldContext(): FieldContext | undefined {
  return inject(FIELD_CONTEXT, undefined);
}

export function useFieldState(id: () => string | undefined) {
  const attrs = useAttrs();
  const context = useFieldContext();
  const field = injectFieldRootContext(null);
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
