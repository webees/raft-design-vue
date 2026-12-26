export function useVideoControlsMenuFocus() {
  let previous: HTMLElement | null = null;
  let ownerDocument: Document | null = null;
  let trigger: HTMLElement | null = null;

  const onPointerdown = (event: PointerEvent) => {
    const current = event.currentTarget as HTMLElement;
    trigger = current;
    if (current.getAttribute("aria-expanded") === "true") return;
    const doc = current.ownerDocument;
    const active = doc.activeElement as HTMLElement | null;
    ownerDocument = doc;
    previous = active && active !== doc.body ? active : null;
  };

  const onKeydown = (event: KeyboardEvent) => {
    const current = event.currentTarget as HTMLElement;
    trigger = current;
    ownerDocument = current.ownerDocument;
    previous = null;
  };

  const finalFocus = () => {
    const element = previous;
    previous = null;
    const active = ownerDocument?.activeElement;
    const movedByItem =
      active &&
      active !== ownerDocument?.body &&
      active !== trigger &&
      !active.closest("[role='menu']");
    if (movedByItem) return false;
    if (element?.isConnected) {
      element.focus({ preventScroll: true });
      return false;
    }
    return true;
  };

  return { triggerProps: { onPointerdown, onKeydown }, finalFocus };
}
