import { ownerWindow } from "./owner-window";

export function dispatchClickWithModifiers(element: Element, source: KeyboardEvent): void {
  const view = ownerWindow(element);
  const EventConstructor = view.PointerEvent ?? view.MouseEvent;
  element.dispatchEvent(
    new EventConstructor("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
      detail: 0,
      pointerType: "",
      shiftKey: source.shiftKey,
      ctrlKey: source.ctrlKey,
      altKey: source.altKey,
      metaKey: source.metaKey,
    }),
  );
}
