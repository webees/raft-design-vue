import { ref, watch, type ComputedRef, type Ref } from "vue";
import { ownerWindow } from "../../lib/owner-window";

/**
 * Keeps `data-overflowing` truthful for the horizontal scroller. Overflow is
 * measured after layout and re-measured when the pre or its content resizes.
 */
export function useCodeBlockOverflow(
  pre: Ref<HTMLElement | null>,
  wrap: ComputedRef<boolean>,
  setLongLines?: (value: boolean) => void,
) {
  const overflowing = ref(false);
  watch(
    [pre, wrap],
    ([element, isWrapped], _previous, onCleanup) => {
      if (!element) {
        overflowing.value = false;
        setLongLines?.(false);
        return;
      }
      const win = ownerWindow(element);
      let resizeObserver: ResizeObserver | undefined;
      let mutationObserver: MutationObserver | undefined;

      const measure = () => {
        overflowing.value = element.scrollWidth > element.clientWidth;
        if (!setLongLines) return;
        if (!isWrapped) {
          setLongLines(overflowing.value);
          return;
        }
        const whiteSpace = element.style.whiteSpace;
        element.style.whiteSpace = "pre";
        setLongLines(element.scrollWidth > element.clientWidth);
        element.style.whiteSpace = whiteSpace;
      };
      const observeChildren = () => {
        if (!resizeObserver) return;
        resizeObserver.observe(element);
        for (const child of element.children) resizeObserver.observe(child);
      };

      measure();
      if (win.ResizeObserver) {
        resizeObserver = new win.ResizeObserver(measure);
        observeChildren();
      }
      if (win.MutationObserver) {
        mutationObserver = new win.MutationObserver(() => {
          observeChildren();
          measure();
        });
        mutationObserver.observe(element, {
          childList: true,
          characterData: true,
          subtree: true,
        });
      }
      onCleanup(() => {
        resizeObserver?.disconnect();
        mutationObserver?.disconnect();
      });
    },
    { immediate: true, flush: "post" },
  );

  return overflowing;
}
