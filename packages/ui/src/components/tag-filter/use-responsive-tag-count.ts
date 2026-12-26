import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { fitTagCount } from "./tag-filter";

/**
 * `maxTagCount="responsive"`: measures, before paint and again on resize,
 * how many of the tags fit the group's room, so the first frame never shows
 * tags it then takes back. The tags are measured in a hidden copy of the row.
 */
export function useResponsiveTagCount(
  enabled: () => boolean,
  count: () => number,
  ownCapOnly: () => boolean,
  key: () => string,
) {
  const rootRef = ref<HTMLElement | null>(null);
  const measureRef = ref<HTMLElement | null>(null);
  const fit = ref(count());
  let observer: ResizeObserver | null = null;

  const measure = () => {
    const root = rootRef.value;
    const ruler = measureRef.value;
    if (!enabled() || !root || !ruler) return;
    const style = getComputedStyle(root);
    const gap = parseFloat(style.columnGap) || 0;
    const parentRoom =
      !ownCapOnly() && root.parentElement
        ? root.parentElement.clientWidth
        : Number.POSITIVE_INFINITY;
    const maxWidth = style.maxWidth.endsWith("px") ? parseFloat(style.maxWidth) : Number.NaN;
    const room = Math.min(
      parentRoom,
      Number.isFinite(maxWidth) ? maxWidth : Number.POSITIVE_INFINITY,
    );
    const outer = (el: HTMLElement) => {
      const m = getComputedStyle(el);
      return (
        el.getBoundingClientRect().width +
        (parseFloat(m.marginInlineStart) || 0) +
        (parseFloat(m.marginInlineEnd) || 0)
      );
    };
    const tags = [...ruler.querySelectorAll<HTMLElement>("[data-measure=tag]")].map(outer);
    const fixedEls = [...ruler.querySelectorAll<HTMLElement>("[data-measure=fixed]")];
    const fixed =
      fixedEls.reduce((sum, el) => sum + outer(el) + gap, 0) +
      (parseFloat(style.paddingInlineEnd) || 0);
    const moreEl = ruler.querySelector<HTMLElement>("[data-measure=more]");
    const more = moreEl ? outer(moreEl) : 0;
    fit.value = fitTagCount({ tags, room, fixed, more, gap });
  };

  const observe = () => {
    observer?.disconnect();
    observer = null;
    const parent = rootRef.value?.parentElement;
    if (!enabled() || ownCapOnly() || !parent || typeof ResizeObserver === "undefined") return;
    observer = new ResizeObserver(() => measure());
    observer.observe(parent);
  };

  onMounted(() => {
    measure();
    observe();
  });
  watch(
    [count, key, enabled, ownCapOnly],
    () => {
      measure();
      observe();
    },
    { flush: "post" },
  );
  onBeforeUnmount(() => observer?.disconnect());

  return {
    rootRef,
    measureRef,
    fit: () => (enabled() ? Math.min(fit.value, count()) : count()),
  };
}
