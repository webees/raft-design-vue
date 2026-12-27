import { cloneVNode, defineComponent, mergeProps, onScopeDispose, type VNode } from "vue";
import { injectTooltipProviderContext, injectTooltipRootContext, useId } from "reka-ui";
import { toElement } from "../../lib/dom";
import { ownerWindow } from "../../lib/owner-window";

/**
 * Reka's `TooltipTrigger` writes `data-state` on its child, which would clobber
 * the radio item's own checked state. This behavior-only trigger wires the same
 * listeners and keeps the rendered radio untouched.
 */
export default defineComponent({
  name: "RaftSegmentedControlItemTrigger",
  inheritAttrs: false,
  props: {
    onElement: { type: Function, default: undefined },
  },
  setup(props, { slots }) {
    const provider = injectTooltipProviderContext();
    const root = injectTooltipRootContext();
    root.contentId ||= useId(undefined, "reka-tooltip-content");

    let pointerDown = false;
    let pointerMoveOpened = false;
    let pointerDoc: Document | undefined;
    let resetTimer: number | undefined;
    let resetView: Window | undefined;

    function onPointerUp() {
      const view = ownerWindow(pointerDoc);
      pointerDoc?.removeEventListener("pointerup", onPointerUp);
      pointerDoc = undefined;
      if (resetTimer !== undefined) resetView?.clearTimeout(resetTimer);
      resetView = view;
      resetTimer = view.setTimeout(() => {
        pointerDown = false;
        resetTimer = undefined;
        resetView = undefined;
      }, 1);
    }
    function onPointerDown(event: PointerEvent) {
      if (root.open && !root.disableClosingTrigger.value) root.onClose();
      if (resetTimer !== undefined) resetView?.clearTimeout(resetTimer);
      resetTimer = undefined;
      resetView = undefined;
      pointerDoc?.removeEventListener("pointerup", onPointerUp);
      pointerDown = true;
      const target = event.currentTarget as Element | null;
      pointerDoc = target?.ownerDocument ?? document;
      pointerDoc.addEventListener("pointerup", onPointerUp, { once: true });
    }
    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      if (!pointerMoveOpened && !provider.isPointerInTransitRef.value) {
        root.onTriggerEnter();
        pointerMoveOpened = true;
      }
    }
    function onPointerLeave() {
      root.onTriggerLeave();
      pointerMoveOpened = false;
    }
    function onFocus(event: FocusEvent) {
      if (pointerDown) return;
      if (
        root.ignoreNonKeyboardFocus.value &&
        !(event.target as HTMLElement).matches?.(":focus-visible")
      ) {
        return;
      }
      root.onOpen();
    }
    function onBlur() {
      root.onClose();
    }
    function onClick() {
      if (!root.disableClosingTrigger.value) root.onClose();
    }
    function cleanup() {
      pointerDoc?.removeEventListener("pointerup", onPointerUp);
      if (resetTimer !== undefined) resetView?.clearTimeout(resetTimer);
      pointerDoc = undefined;
      resetTimer = undefined;
      resetView = undefined;
      pointerDown = false;
    }
    onScopeDispose(cleanup);

    return () => {
      const node: VNode | undefined = slots.default?.()[0];
      if (!node) return null;
      const handlers = root.disabled.value
        ? {}
        : {
            onClick,
            onFocus,
            onPointerdown: onPointerDown,
            onPointerleave: onPointerLeave,
            onPointermove: onPointerMove,
            onBlur,
          };
      return cloneVNode(
        node,
        mergeProps(
          {
            ref: (value: unknown) => {
              const element = toElement(value);
              root.onTriggerChange(element ?? undefined);
              props.onElement?.(element);
            },
            "aria-describedby": root.open.value ? root.contentId : undefined,
            "data-grace-area-trigger": "",
          },
          handlers,
        ),
      );
    };
  },
});
