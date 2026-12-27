import { isHTMLElement } from "./owner-window";

export type FocusTarget =
  | boolean
  | HTMLElement
  | null
  | undefined
  | (() => boolean | HTMLElement | null | undefined);

function resolveFocusTarget(value: FocusTarget): boolean | HTMLElement | undefined {
  const target = typeof value === "function" ? value() : value;
  return target ?? undefined;
}

function focusElement(event: Event, target: boolean | HTMLElement | undefined) {
  if (target === false) {
    event.preventDefault();
  } else if (isHTMLElement(target)) {
    event.preventDefault();
    const ownerDocument = target.ownerDocument;
    const restoreFocus = () => {
      if (target.isConnected && ownerDocument.activeElement !== target) target.focus();
    };
    restoreFocus();
    const view = ownerDocument.defaultView;
    view?.queueMicrotask(() => {
      restoreFocus();
      view.setTimeout(restoreFocus, 0);
    });
  }
}

export function createFocusHandlers(
  getInitial: () => FocusTarget,
  getFinal: () => FocusTarget,
  options: {
    functionOnlyOpen?: boolean;
    functionOnlyClose?: boolean;
    onOpenAutoFocus?: (event: Event) => void;
    onCloseAutoFocus?: (event: Event) => void;
  } = {},
) {
  return {
    onOpenAutoFocus(event: Event) {
      options.onOpenAutoFocus?.(event);
      if (event.defaultPrevented) return;
      const initial = getInitial();
      if (options.functionOnlyOpen) {
        if (typeof initial !== "function") return;
        event.preventDefault();
        const target = resolveFocusTarget(initial);
        if (isHTMLElement(target)) target.focus();
        return;
      }
      focusElement(event, resolveFocusTarget(initial));
    },
    onCloseAutoFocus(event: Event) {
      options.onCloseAutoFocus?.(event);
      if (event.defaultPrevented) return;
      const final = getFinal();
      if (options.functionOnlyClose && typeof final !== "function") return;
      focusElement(event, resolveFocusTarget(final));
    },
  };
}

export function createPropFocusHandlers<
  Props extends {
    initialFocus?: FocusTarget;
    finalFocus?: FocusTarget;
    onOpenAutoFocus?: (event: Event) => void;
    onCloseAutoFocus?: (event: Event) => void;
  },
>(props: Props, options: { functionOnlyOpen?: boolean; functionOnlyClose?: boolean } = {}) {
  return createFocusHandlers(
    () => props.initialFocus as FocusTarget,
    () => props.finalFocus as FocusTarget,
    {
      ...options,
      onOpenAutoFocus: (event) => props.onOpenAutoFocus?.(event),
      onCloseAutoFocus: (event) => props.onCloseAutoFocus?.(event),
    },
  );
}
