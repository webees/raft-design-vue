import {
  computed,
  defineComponent,
  inject,
  provide,
  type ComputedRef,
  type InjectionKey,
  type PropType,
  type VNodeChild,
} from "vue";
import { ownerWindow } from "./owner-window";

type PortalContainer = HTMLElement | null | undefined;

const PortalContainerKey: InjectionKey<ComputedRef<PortalContainer>> =
  Symbol("raft-portal-container");

export type PortalContainerProviderProps = {
  container: HTMLElement | null;
  children?: VNodeChild;
};

/** Sets the document container every raft-ui overlay under it uses by default. */
export const PortalContainerProvider = defineComponent({
  name: "RaftPortalContainerProvider",
  props: {
    container: { type: [Object, Function] as PropType<HTMLElement | null>, required: true },
  },
  setup(props, { slots }) {
    provide(
      PortalContainerKey,
      computed(() => props.container),
    );
    return () => slots.default?.();
  },
});

export function usePortalContainerRef(): ComputedRef<PortalContainer> {
  return inject(
    PortalContainerKey,
    computed(() => undefined),
  );
}

export function usePortalContainer(): PortalContainer {
  return usePortalContainerRef().value;
}

export function usePortalWindowRef(): ComputedRef<(Window & typeof globalThis) | undefined> {
  const container = usePortalContainerRef();
  return computed(() => (container.value ? ownerWindow(container.value) : undefined));
}

export function usePortalWindow(): (Window & typeof globalThis) | undefined {
  return usePortalWindowRef().value;
}

export function useOverlayPortalNodeRef(): ComputedRef<HTMLElement | null> {
  const container = usePortalContainerRef();
  return computed(() => {
    if (container.value !== undefined) return container.value;
    return typeof document === "undefined" ? null : document.body;
  });
}

export function useOverlayPortalNode(): HTMLElement | null {
  return useOverlayPortalNodeRef().value;
}
