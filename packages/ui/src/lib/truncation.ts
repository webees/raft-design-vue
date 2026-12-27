/**
 * Whether a text is cut off, and when to look again.
 *
 * Ported from raft-design's `lib/truncation.ts`. Each window keeps its own
 * observer and animation frame; Vue batches the committed ref updates itself.
 */

import { ownerWindow } from "./owner-window";

/** `undefined`: not known yet, or the element has no box (hidden, not laid out). */
export type Truncation = boolean | undefined;

export interface TruncationTarget {
  observe: () => Array<Element | null | undefined>;
  watch: () => Node | null | undefined;
  isolate?: () => () => void;
  read: () => Truncation;
  commit: (truncated: Truncation) => void;
}

const TOLERANCE = 0.5;

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function contentBox(element: Element): Box | undefined {
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return undefined;
  const view = element.ownerDocument.defaultView;
  const style = view?.getComputedStyle(element);
  const px = (value: string | undefined) => Number.parseFloat(value ?? "") || 0;
  return {
    left: rect.left + px(style?.borderLeftWidth) + px(style?.paddingLeft),
    right: rect.right - px(style?.borderRightWidth) - px(style?.paddingRight),
    top: rect.top + px(style?.borderTopWidth) + px(style?.paddingTop),
    bottom: rect.bottom - px(style?.borderBottomWidth) - px(style?.paddingBottom),
  };
}

function overflows(rects: ArrayLike<DOMRect>, box: Box) {
  for (const rect of Array.from(rects)) {
    if (rect.width === 0 && rect.height === 0) continue;
    if (rect.right > box.right + TOLERANCE || rect.left < box.left - TOLERANCE) return true;
    if (rect.top + rect.height / 2 > box.bottom + TOLERANCE) return true;
  }
  return false;
}

export function measureElement(element: Element): Truncation {
  if (!element.isConnected) return undefined;
  const box = contentBox(element);
  if (!box) return undefined;
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  return overflows(range.getClientRects(), box);
}

export function measureContent(text: Element, content: Element): Truncation {
  if (!text.isConnected) return undefined;
  const box = contentBox(text);
  if (!box) return undefined;
  return overflows(content.getClientRects(), box);
}

export function readNow(target: TruncationTarget): Truncation {
  const restore = target.isolate?.();
  try {
    return target.read();
  } finally {
    restore?.();
  }
}

type View = Window & typeof globalThis;

interface Measurer {
  view: View;
  targets: Set<TruncationTarget>;
  pending: Set<TruncationTarget>;
  frame: number;
  resizeObserver?: ResizeObserver;
  mutationObserver?: MutationObserver;
  fontsListening: boolean;
}

const measurers = new WeakMap<Window, Measurer>();
const measurerOf = new WeakMap<TruncationTarget, Measurer>();
const byElement = new WeakMap<Node, TruncationTarget>();

function measurerFor(view: View): Measurer {
  let measurer = measurers.get(view);
  if (!measurer) {
    measurer = { view, targets: new Set(), pending: new Set(), frame: 0, fontsListening: false };
    measurers.set(view, measurer);
  }
  return measurer;
}

function flush(measurer: Measurer) {
  measurer.frame = 0;
  const { pending, targets } = measurer;
  const batch = Array.from(pending).filter((target) => targets.has(target));
  pending.clear();
  const restores: (() => void)[] = [];
  let results: Truncation[];
  try {
    for (const target of batch) {
      const restore = target.isolate?.();
      if (restore) restores.push(restore);
    }
    results = batch.map((target) => target.read());
  } finally {
    for (const restore of restores) restore();
  }
  batch.forEach((target, index) => {
    if (targets.has(target)) target.commit(results[index]);
  });
}

function scheduleMeasure(target: TruncationTarget) {
  const measurer = measurerOf.get(target);
  if (!measurer?.targets.has(target)) return;
  measurer.pending.add(target);
  const { view } = measurer;
  if (measurer.frame === 0 && typeof view.requestAnimationFrame === "function") {
    measurer.frame = view.requestAnimationFrame(() => flush(measurer));
  }
}

function scheduleAll(measurer: Measurer) {
  for (const target of measurer.targets) scheduleMeasure(target);
}

function ownerOf(node: Node | null): TruncationTarget | undefined {
  for (let current = node; current; current = current.parentNode) {
    const target = byElement.get(current);
    if (target) return target;
  }
  return undefined;
}

function observers(measurer: Measurer) {
  const { view } = measurer;
  if (!measurer.resizeObserver && "ResizeObserver" in view) {
    measurer.resizeObserver = new view.ResizeObserver((entries) => {
      for (const entry of entries) {
        const target = byElement.get(entry.target);
        if (target) scheduleMeasure(target);
      }
    });
  }
  if (!measurer.mutationObserver && "MutationObserver" in view) {
    measurer.mutationObserver = new view.MutationObserver((records) => {
      for (const record of records) {
        const target = ownerOf(record.target);
        if (target) scheduleMeasure(target);
      }
    });
  }
  const fonts = (view.document as Document & { fonts?: FontFaceSet }).fonts;
  if (!measurer.fontsListening && fonts && typeof fonts.addEventListener === "function") {
    fonts.addEventListener("loadingdone", () => scheduleAll(measurer));
    measurer.fontsListening = true;
  }
}

export function observeTruncation(target: TruncationTarget) {
  const observed = target.observe().filter((element): element is Element => element != null);
  const first = observed[0];
  if (!first || typeof window === "undefined") return () => undefined;
  const measurer = measurerFor(ownerWindow(first));
  const { targets } = measurer;
  observers(measurer);
  targets.add(target);
  measurerOf.set(target, measurer);
  for (const element of observed) {
    byElement.set(element, target);
    measurer.resizeObserver?.observe(element);
  }
  const watched = target.watch();
  if (watched) {
    byElement.set(watched, target);
    measurer.mutationObserver?.observe(watched, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }
  scheduleMeasure(target);

  return () => {
    targets.delete(target);
    measurer.pending.delete(target);
    for (const element of observed) {
      if (byElement.get(element) === target) byElement.delete(element);
      measurer.resizeObserver?.unobserve(element);
    }
    if (watched && byElement.get(watched) === target) byElement.delete(watched);
    if (targets.size === 0) {
      measurer.mutationObserver?.disconnect();
      measurer.mutationObserver = undefined;
    }
  };
}
