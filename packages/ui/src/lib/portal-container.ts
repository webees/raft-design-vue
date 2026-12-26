import {
  computed,
  defineComponent,
  inject,
  provide,
  type ComputedRef,
  type InjectionKey,
  type PropType,
} from "vue";

type PortalContainer = HTMLElement | null | undefined;

const PortalContainerKey: InjectionKey<ComputedRef<PortalContainer>> =
  Symbol("raft-portal-container");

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

export function usePortalContainer(): ComputedRef<PortalContainer> {
  return inject(
    PortalContainerKey,
    computed(() => undefined),
  );
}

export function usePortalWindow(): ComputedRef<Window | undefined> {
  const container = usePortalContainer();
  return computed(() => container.value?.ownerDocument.defaultView ?? undefined);
}

export function useOverlayPortalNode(): ComputedRef<HTMLElement | null> {
  const container = usePortalContainer();
  return computed(() => {
    if (container.value !== undefined) return container.value;
    return typeof document === "undefined" ? null : document.body;
  });
}
