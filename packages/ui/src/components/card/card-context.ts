import {
  computed,
  inject,
  provide,
  toValue,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
} from "vue";
import type { CardVariant } from "./card.variants";

const CARD_VARIANT: InjectionKey<ComputedRef<CardVariant>> = Symbol("raft-card-variant");

export function provideCardVariant(variant: MaybeRefOrGetter<CardVariant>) {
  provide(
    CARD_VARIANT,
    computed(() => toValue(variant)),
  );
}

export function useCardVariant(): ComputedRef<CardVariant> {
  return inject(
    CARD_VARIANT,
    computed(() => "default" as const),
  );
}
