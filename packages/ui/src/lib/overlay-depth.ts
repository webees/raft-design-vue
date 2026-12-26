import {
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  type InjectionKey,
  type PropType,
  type Ref,
} from "vue";

import { provideDialogSheetReset } from "../components/dialog/dialog-sheet-context";

/**
 * A modal surface: a centred dialog (Dialog, AlertDialog, or an app's own
 * modal) or a sheet (Drawer). The stack is outermost first; a portal keeps
 * the context.
 */
export type OverlayLayerKind = "dialog" | "drawer";

const OVERLAY_STACK_KEY: InjectionKey<Ref<readonly OverlayLayerKind[]>> =
  Symbol("raft-overlay-stack");
type OpenEntry = { kind: OverlayLayerKind };
type OverlaySelf = { kind: OverlayLayerKind; modal: boolean; entry: OpenEntry | null };
const OVERLAY_SELF_KEY: InjectionKey<OverlaySelf> = Symbol("raft-overlay-self");
const openOrder = shallowRef<readonly OpenEntry[]>([]);

function useOverlayStack() {
  return inject(OVERLAY_STACK_KEY, null);
}

/**
 * The kind of surface a popup is opened in, or null at the top level. raft-ui's
 * roots add themselves to the stack; an app's own modal can use
 * `OverlayLayer` the same way.
 */
export function useParentOverlayKind() {
  const stack = useOverlayStack();
  return computed<OverlayLayerKind | null>(() => {
    const elements = stack?.value;
    return elements && elements.length > 1 ? (elements[elements.length - 2] ?? null) : null;
  });
}

/**
 * The surface a root is written in, before the root adds its own layer.
 * For a root that needs to know what it is stacked on.
 */
export function useEnclosingOverlayKind() {
  const stack = useOverlayStack();
  return computed<OverlayLayerKind | null>(() => stack?.value.at(-1) ?? null);
}

/**
 * The surface this scrim is stacked on: first its tree parent, then the modal
 * surface opened immediately before it in the document.
 */
export function useStackedOnKind() {
  const fromTree = useParentOverlayKind();
  const self = inject(OVERLAY_SELF_KEY, null);
  return computed<OverlayLayerKind | null>(() => {
    if (fromTree.value) return fromTree.value;
    if (!self?.entry) return null;
    const index = openOrder.value.indexOf(self.entry);
    return index > 0 ? (openOrder.value[index - 1]?.kind ?? null) : null;
  });
}

/** Whether an overlay is nested in another: its own prop or the stack above it. */
export function useOverlayNested(nested?: () => boolean | undefined) {
  const stackedOn = useStackedOnKind();
  return computed(() => Boolean(nested?.()) || stackedOn.value !== null);
}

const OVERLAY_LAYER_PROPS = {
  kind: { type: String as PropType<OverlayLayerKind>, required: true },
  modal: { type: Boolean, required: true },
} as const;

/** Adds a modal surface to the stack for everything under it. */
export const OverlayLayer = defineComponent({
  name: "RaftOverlayLayer",
  props: OVERLAY_LAYER_PROPS,
  setup(props, { slots }) {
    const parent = useOverlayStack();
    const entry: OpenEntry | null = props.modal ? { kind: props.kind } : null;
    onMounted(() => {
      if (entry) openOrder.value = [...openOrder.value, entry];
    });
    onBeforeUnmount(() => {
      if (entry) openOrder.value = openOrder.value.filter((item) => item !== entry);
    });
    provide(OVERLAY_SELF_KEY, {
      get kind() {
        return props.kind;
      },
      get modal() {
        return props.modal;
      },
      entry,
    });
    provide(
      OVERLAY_STACK_KEY,
      computed(() =>
        props.modal ? [...(parent?.value ?? []), props.kind] : (parent?.value ?? []),
      ),
    );
    return () => slots.default?.();
  },
});

const PopupSheetReset = defineComponent({
  name: "RaftPopupSheetReset",
  setup(_, { slots }) {
    provideDialogSheetReset();
    return () => slots.default?.();
  },
});

/**
 * An app's own modal surface. raft-ui's roots already add themselves; use
 * this for a dialog-like surface the library does not own so the popups inside
 * it nest correctly.
 */
export const OverlayLayerProvider = defineComponent({
  name: "RaftOverlayLayerProvider",
  props: OVERLAY_LAYER_PROPS,
  setup(props, { slots }) {
    return () =>
      h(
        OverlayLayer,
        { kind: props.kind, modal: props.modal },
        { default: () => h(PopupSheetReset, null, { default: () => slots.default?.() }) },
      );
  },
});
