import { computed, onBeforeUnmount, ref, toValue, watch, type CSSProperties } from "vue";

import { cn } from "../../lib/cn";
import { toElement } from "../../lib/dom";
import { scrollAreaClassNames } from "./class-names";
import { scrollToElement } from "./scroll-to-element";
import type { ScrollAreaContainerOptions, ScrollAreaScrollToElementOptions } from "./types";
import { effectiveHideDelay, scrollAreaContainerClassName, useScrollbars } from "./use-scrollbars";

const railInsetEdges = ["top", "bottom", "left", "right"] as const;
let timelineIds = 0;

function rootStyle(
  timelines: string,
  railInset: Partial<Record<(typeof railInsetEdges)[number], number | undefined>>,
): CSSProperties {
  const vars: Record<string, string> = {
    "--r-scroll-area-timeline-x": `--r-scroll-area-x-${timelines}`,
    "--r-scroll-area-timeline-y": `--r-scroll-area-y-${timelines}`,
  };
  for (const edge of railInsetEdges) {
    const value = railInset[edge];
    if (value !== undefined) vars[`--r-scroll-area-rail-inset-${edge}`] = `${value}px`;
  }
  return vars as CSSProperties;
}

/**
 * ScrollArea's scrollbars for an element you render yourself. It measures
 * the element that scrolls (the container), listens to its scroll, and keeps
 * the state; you render the elements.
 */
export function useScrollAreaContainer(options: ScrollAreaContainerOptions = {}) {
  const fade = computed(() => toValue(options.fade) ?? false);
  const guttersPosition = computed(() => toValue(options.guttersPosition) ?? "sticky");
  const hideDelay = computed(() => toValue(options.hideDelay) ?? 600);
  const orientation = computed(() => toValue(options.orientation) ?? "vertical");
  const overscroll = computed(() => toValue(options.overscroll) ?? "none");
  const railInset = computed(() => toValue(options.railInset) ?? null);
  const size = computed(() => toValue(options.size) ?? "medium");
  const trigger = computed(() => toValue(options.trigger) ?? "hover");
  const effectiveDelay = computed(() => effectiveHideDelay(trigger.value, hideDelay.value));

  const containerRef = options.containerRef ?? ref<HTMLElement | null>(null);
  const frameRef = options.frameRef ?? ref<HTMLElement | null>(null);
  const guttersRef = options.guttersRef ?? ref<HTMLElement | null>(null);
  const contentRef = options.contentRef ?? ref<HTMLElement | null>(null);
  const fadeRef = options.fadeRef ?? ref<HTMLElement | null>(null);
  const timelines = `${timelineIds++}`;
  const rootRef = computed(() =>
    guttersPosition.value === "sticky" ? containerRef.value : frameRef.value,
  );

  const bars = useScrollbars({
    containerRef,
    contentRef,
    fadeRef,
    guttersPosition,
    guttersRef,
    hideDelay: effectiveDelay,
    onEdgeChange: (edges) => options.onEdgeChange?.(edges),
    orientation,
    rootRef,
    trigger,
    fade,
  });

  const blockStyle = computed(() =>
    rootStyle(timelines, {
      bottom: railInset.value?.bottom,
      left: railInset.value?.left,
      right: railInset.value?.right,
      top: railInset.value?.top,
    }),
  );

  const blockClassName = computed(() =>
    scrollAreaClassNames({
      fade: fade.value,
      guttersPosition: guttersPosition.value,
      orientation: orientation.value,
      overscroll: overscroll.value,
      rails: bars.rails,
      size: size.value,
      trigger: trigger.value,
    }),
  );

  const scroller = computed(() =>
    cn(guttersPosition.value === "sticky" ? blockClassName.value : scrollAreaContainerClassName),
  );

  const binding = {
    containerRef,
    rails: bars.rails,
    setDragging: bars.setDragging,
    setGuttersRef: bars.setGuttersRef,
    setXThumbRef: bars.setXThumbRef,
    setYThumbRef: bars.setYThumbRef,
  };

  const setContainer = (element: unknown) => {
    containerRef.value = toElement(element);
  };

  const scrollTo = (element: Element, scrollOptions?: ScrollAreaScrollToElementOptions) => {
    const container = containerRef.value;
    if (container) scrollToElement(container, element, orientation.value, scrollOptions);
  };

  const measure = () => bars.measure(true);
  const actions = { measure, scrollToElement: scrollTo };

  watch(
    () => options.actionsRef,
    (next, previous) => {
      if (previous && previous.value === actions) previous.value = null;
      if (next) next.value = actions;
    },
    { immediate: true },
  );
  onBeforeUnmount(() => {
    if (options.actionsRef?.value === actions) options.actionsRef.value = null;
  });

  return {
    binding,
    blockClassName,
    blockStyle,
    containerRef,
    contentRef,
    fadeRef,
    frameRef,
    guttersPosition,
    guttersRef,
    measure,
    orientation,
    rails: bars.rails,
    scrollToElement: scrollTo,
    scrollable: bars.scrollable,
    scroller,
    setContainer,
    setDragging: bars.setDragging,
    setGuttersRef: bars.setGuttersRef,
    setXThumbRef: bars.setXThumbRef,
    setYThumbRef: bars.setYThumbRef,
    xThumbRef: bars.xThumbRef,
    yThumbRef: bars.yThumbRef,
  };
}
