import { inject, provide, type InjectionKey, type Ref } from "vue";

export type ContextMenuPoint = { x: number; y: number } | null;

const ContextMenuPointKey: InjectionKey<Ref<ContextMenuPoint>> = Symbol("RaftContextMenuPoint");

export function provideContextMenuPoint(point: Ref<ContextMenuPoint>) {
  provide(ContextMenuPointKey, point);
}

export function useContextMenuPoint() {
  return inject(ContextMenuPointKey, undefined);
}
