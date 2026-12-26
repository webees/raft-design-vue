import { onBeforeUnmount, watch, type Ref } from "vue";

const FIELD_EVENTS = ["focus", "blur", "input", "change"] as const;

/** Gives a clipped value its whole text as `title`, and removes it again when it fits. */
export function useOverflowTitle(
  element: Ref<HTMLElement | null | undefined>,
  title?: () => string | undefined,
) {
  let observer: ResizeObserver | undefined;
  let current: HTMLElement | null = null;
  let detachField: (() => void) | undefined;

  const sync = () => {
    const node = current;
    if (!node) return;
    const explicit = title?.();
    if (explicit !== undefined) {
      node.title = explicit;
      return;
    }
    if (node.localName === "input") {
      const input = node as HTMLInputElement;
      const text = input.value.trim();
      const canMeasure = input.readOnly || input.ownerDocument.activeElement !== input;
      const cut = canMeasure && input.scrollWidth > input.clientWidth;
      if (text && cut) node.title = input.value;
      else node.removeAttribute("title");
      return;
    }
    const cut =
      node.scrollWidth > node.clientWidth + 1 ||
      Array.from(node.children).some((child) => child.scrollWidth > child.clientWidth + 1);
    const text = node.textContent?.trim() ?? "";
    if (text && cut) node.title = text;
    else node.removeAttribute("title");
  };

  const connect = (node: HTMLElement | null | undefined) => {
    detachField?.();
    detachField = undefined;
    if (observer && current) observer.unobserve(current);
    current = node ?? null;
    if (!current) return;
    if (title?.() !== undefined) {
      sync();
      return;
    }
    observer ??= typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(sync);
    observer?.observe(current);
    if (current.localName === "input") {
      const measure = () => sync();
      for (const type of FIELD_EVENTS) current.addEventListener(type, measure);
      detachField = () => {
        for (const type of FIELD_EVENTS) current?.removeEventListener(type, measure);
      };
    }
    sync();
  };

  watch([element, () => title?.()], ([node]) => connect(node), { immediate: true });
  onBeforeUnmount(() => {
    detachField?.();
    observer?.disconnect();
  });

  return sync;
}
