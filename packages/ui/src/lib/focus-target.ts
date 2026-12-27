import { isHTMLElement } from "./owner-window";
import { callHandlers } from "./call-handlers";

export type FocusTarget =
  | boolean
  | HTMLElement
  | null
  | undefined
  | (() => boolean | HTMLElement | null | undefined);

export function resolveFocusTarget(value: FocusTarget): boolean | HTMLElement | undefined {
  const target = typeof value === "function" ? value() : value;
  return target ?? undefined;
}

function invokeFocusHandler(handlers: unknown, event: Event): boolean {
  let cancelled = false;
  const preventDefault = event.preventDefault;
  const original = Object.getOwnPropertyDescriptor(event, "preventDefault");
  Object.defineProperty(event, "preventDefault", {
    configurable: true,
    value(this: Event) {
      cancelled = true;
      preventDefault.call(this);
    },
  });
  try {
    callHandlers(handlers, event);
  } finally {
    if (original) Object.defineProperty(event, "preventDefault", original);
    else Reflect.deleteProperty(event, "preventDefault");
  }
  return cancelled;
}

function scheduleFocus(target: HTMLElement) {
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

export function focusResolvedTarget(target: boolean | HTMLElement | undefined) {
  if (isHTMLElement(target)) scheduleFocus(target);
}

function focusElement(event: Event, target: boolean | HTMLElement | undefined) {
  if (target === false) {
    event.preventDefault();
  } else if (isHTMLElement(target)) {
    event.preventDefault();
    scheduleFocus(target);
  }
}

export function createFocusHandlers(
  getInitial: () => FocusTarget,
  getFinal: () => FocusTarget,
  options: {
    functionOnlyOpen?: boolean;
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
      if (invokeFocusHandler(options.onCloseAutoFocus, event)) return;
      focusElement(event, resolveFocusTarget(getFinal()));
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
>(props: Props, options: { functionOnlyOpen?: boolean } = {}) {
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
