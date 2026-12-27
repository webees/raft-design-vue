import {
  computed,
  defineComponent,
  inject,
  provide,
  type ComputedRef,
  type InjectionKey,
} from "vue";
import type { PanelStackChangeReason } from "./panel-stack";

export type PanelStackContextValue = {
  pop: (reason: PanelStackChangeReason) => void;
};

const stackKey: InjectionKey<PanelStackContextValue> = Symbol("raft-panel-stack");

export function providePanelStack(context: PanelStackContextValue) {
  provide(stackKey, context);
}

export function usePanelStack() {
  return inject(stackKey, null);
}

export type PageSlotValue = {
  entryKey: string;
  depth: number;
  current: boolean;
  exiting: boolean;
  enter: boolean;
};

const pageSlotKey: InjectionKey<ComputedRef<PageSlotValue>> = Symbol("raft-panel-stack-page-slot");

export function usePanelStackPageSlot() {
  return inject(pageSlotKey, null);
}

export const PageSlotProvider = defineComponent({
  name: "RaftPanelStackPageSlot",
  props: {
    entryKey: { type: String, required: true },
    depth: { type: Number, required: true },
    current: { type: Boolean, default: false },
    exiting: { type: Boolean, default: false },
    enter: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    provide(
      pageSlotKey,
      computed<PageSlotValue>(() => ({
        entryKey: props.entryKey,
        depth: props.depth,
        current: props.current,
        exiting: props.exiting,
        enter: props.enter,
      })),
    );
    return () => slots.default?.();
  },
});
