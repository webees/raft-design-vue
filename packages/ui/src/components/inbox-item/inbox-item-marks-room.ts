import { onBeforeUnmount, toValue, watch, type MaybeRefOrGetter } from "vue";

import { ownerWindow } from "../../lib/owner-window";

/** Writes the room taken by a compact line's marks and its column gap. */
export function useInboxItemMarksRoom(line: MaybeRefOrGetter<HTMLElement | null | undefined>) {
  let release: (() => void) | undefined;

  const stop = watch(
    () => toValue(line),
    (element) => {
      release?.();
      release = undefined;
      if (!element) return;
      const view = ownerWindow(element);
      if (typeof view.ResizeObserver === "undefined") return;

      let marks: HTMLElement | null = null;
      let written: string | undefined;
      const write = (width: number) => {
        const gap = Number.parseFloat(view.getComputedStyle(element).columnGap) || 0;
        const room = width > 0 ? `${width + gap}px` : "0px";
        if (room === written) return;
        written = room;
        element.style.setProperty("--inbox-item-marks-room", room);
      };
      const resizes = new view.ResizeObserver((entries) => {
        const entry = entries[entries.length - 1];
        write(entry?.borderBoxSize?.[0]?.inlineSize ?? entry?.contentRect.width ?? 0);
      });
      const find = () => {
        const next = element.querySelector<HTMLElement>(":scope > [data-slot=inbox-item-marks]");
        if (next === marks) return;
        if (marks) resizes.unobserve(marks);
        marks = next;
        if (marks) resizes.observe(marks);
        else write(0);
      };

      find();
      const children = new view.MutationObserver(find);
      children.observe(element, { childList: true });
      release = () => {
        children.disconnect();
        resizes.disconnect();
        element.style.removeProperty("--inbox-item-marks-room");
      };
    },
    { immediate: true, flush: "post" },
  );

  onBeforeUnmount(() => {
    stop();
    release?.();
  });
}
