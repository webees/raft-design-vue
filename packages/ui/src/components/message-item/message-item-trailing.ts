import { ownerWindow } from "../../lib/owner-window";

const TRAILING_GAP_PX = 8;
const BODY_SELECTOR = '[data-slot="message-item-body"]';
const TEXT_BLOCKS = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "SPAN"]);
const BLOCKS = new Set([
  ...TEXT_BLOCKS,
  "UL",
  "OL",
  "BLOCKQUOTE",
  "PRE",
  "TABLE",
  "DIV",
  "FIGURE",
  "IMG",
]);

const slotOfBody = new WeakMap<Element, Element>();
const pendingWidths = new Map<HTMLElement, number>();
const pendingStamps = new Map<HTMLElement, Element>();
const activeTargets = new WeakSet<Element>();
const observers = new Map<Window, { observer: ResizeObserver; targets: Set<Element> }>();
let frame: { view: Window; id: number } | null = null;

function flush() {
  frame = null;
  for (const [body, width] of pendingWidths) {
    body.style.setProperty("--message-trailing-width", `${Math.ceil(width) + TRAILING_GAP_PX}px`);
  }
  for (const [body, slot] of pendingStamps) {
    if (body.contains(slot)) {
      stampLastLine(body, slot);
    }
  }
  pendingWidths.clear();
  pendingStamps.clear();
}

function scheduleFrame(target: Element) {
  if (frame) return;
  const view = ownerWindow(target);
  frame = { view, id: view.requestAnimationFrame(flush) };
}

function cancelIdleFrame() {
  if (!frame || pendingWidths.size > 0 || pendingStamps.size > 0) return;
  frame.view.cancelAnimationFrame(frame.id);
  frame = null;
}

function trailingObserver(target: Element): ResizeObserver | null {
  const view = ownerWindow(target);
  if (typeof view.ResizeObserver === "undefined") {
    return null;
  }
  let entry = observers.get(view);
  if (!entry) {
    const observer = new view.ResizeObserver((entries) => {
      for (const record of entries) {
        const target = record.target as HTMLElement;
        if (!activeTargets.has(target)) continue;
        const slot = slotOfBody.get(target);
        if (slot) {
          pendingStamps.set(target, slot);
          scheduleFrame(target);
          continue;
        }
        const body = target.closest<HTMLElement>(BODY_SELECTOR);
        if (!body) continue;
        const box = record.borderBoxSize?.[0];
        pendingWidths.set(body, box ? box.inlineSize : record.contentRect.width);
        scheduleFrame(body);
      }
    });
    entry = { observer, targets: new Set() };
    observers.set(view, entry);
  }
  return entry.observer;
}

function observeTarget(target: Element, observer: ResizeObserver) {
  activeTargets.add(target);
  const entry = observers.get(ownerWindow(target));
  entry?.targets.add(target);
  observer.observe(target);
}

function unobserveTarget(target: Element, observer: ResizeObserver) {
  activeTargets.delete(target);
  const view = ownerWindow(target);
  const entry = observers.get(view);
  observer.unobserve(target);
  entry?.targets.delete(target);
  if (entry?.targets.size === 0) {
    observer.disconnect();
    observers.delete(view);
  }
}

function lastBlock(body: Element, slot: Element): Element | null {
  let el: Element | null = slot.previousElementSibling;
  while (el && !BLOCKS.has(el.tagName)) {
    el = el.previousElementSibling;
  }
  while (
    el &&
    el.tagName === "DIV" &&
    !el.hasAttribute("data-slot") &&
    el.lastElementChild &&
    BLOCKS.has(el.lastElementChild.tagName)
  ) {
    el = el.lastElementChild;
  }
  return el && body.contains(el) ? el : null;
}

function lastLine(block: Element): Element | null {
  if (TEXT_BLOCKS.has(block.tagName)) {
    return block;
  }
  if (block.tagName === "UL" || block.tagName === "OL") {
    const item = block.lastElementChild;
    if (item?.tagName !== "LI") {
      return null;
    }
    const inner = item.lastElementChild;
    if (inner && inner.tagName === "P") {
      return inner;
    }
    return inner && BLOCKS.has(inner.tagName) ? null : item;
  }
  if (block.tagName === "BLOCKQUOTE") {
    const inner = block.lastElementChild;
    return inner && inner.tagName === "P" ? inner : null;
  }
  return null;
}

function stampLastLine(body: HTMLElement, slot: Element) {
  const block = lastBlock(body, slot);
  const line = block ? lastLine(block) : null;
  const previous = body.querySelector("[data-trailing-line]");
  if (previous && previous !== line) {
    previous.removeAttribute("data-trailing-line");
  }
  if (line && !line.hasAttribute("data-trailing-line")) {
    line.setAttribute("data-trailing-line", "");
  }
  const ending = line ? "line" : "block";
  if (body.dataset.trailing !== ending) {
    body.dataset.trailing = ending;
  }
}

export function observeTrailing(slot: HTMLElement) {
  const body = slot.closest<HTMLElement>(BODY_SELECTOR);
  if (body) {
    stampLastLine(body, slot);
  }
  const observer = trailingObserver(slot);
  if (!observer) {
    return () => undefined;
  }
  observeTarget(slot, observer);
  if (body) {
    slotOfBody.set(body, slot);
    observeTarget(body, observer);
  }
  return () => {
    unobserveTarget(slot, observer);
    if (!body) {
      cancelIdleFrame();
      return;
    }
    unobserveTarget(body, observer);
    slotOfBody.delete(body);
    pendingWidths.delete(body);
    pendingStamps.delete(body);
    cancelIdleFrame();
    body.querySelector("[data-trailing-line]")?.removeAttribute("data-trailing-line");
    delete body.dataset.trailing;
    body.style.removeProperty("--message-trailing-width");
  };
}

export function stampTrailingSlot(slot: HTMLElement) {
  const body = slot.closest<HTMLElement>(BODY_SELECTOR);
  if (body) {
    stampLastLine(body, slot);
  }
}
