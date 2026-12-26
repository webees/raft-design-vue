import { onBeforeUnmount, toValue, watch, type MaybeRefOrGetter } from "vue";

const messageRoom = { minRem: 10, afterSenderEm: 4 };

const statusWord = "[data-inbox-item-status-word]";
const statusPart = `${statusWord}, [data-slot=inbox-item-status-pixel]`;
const marksPart = ":scope > [data-slot=inbox-item-marks]";
const prefixPart = "[data-slot=inbox-item-location], [data-slot=inbox-item-sender]";
const pixelAttribute = "data-status-pixel";

const ownerDocument = (element: Element) => element.ownerDocument;
const ownerWindow = (element: Element) => element.ownerDocument.defaultView ?? window;

const widths = new WeakMap<Element, { width: number; key: string; fonts: number }>();
const fontGenerations = new WeakMap<Document, number>();

function fontGeneration(doc: Document): number {
  let generation = fontGenerations.get(doc);
  if (generation === undefined) {
    generation = 0;
    fontGenerations.set(doc, generation);
    doc.fonts?.addEventListener("loadingdone", () => {
      fontGenerations.set(doc, (fontGenerations.get(doc) ?? 0) + 1);
    });
  }
  return generation;
}

function widthKey(el: Element): string {
  const style = ownerWindow(el).getComputedStyle(el);
  return [el.className, style.font, style.letterSpacing, style.wordSpacing, el.textContent].join(
    "|",
  );
}

function keptWidth(el: Element): number | null {
  const kept = widths.get(el);
  if (!kept || kept.fonts !== fontGeneration(ownerDocument(el))) return null;
  return kept.key === widthKey(el) ? kept.width : null;
}

function keepWidth(el: Element, width: number) {
  widths.set(el, { width, key: widthKey(el), fonts: fontGeneration(ownerDocument(el)) });
}

function shownWord(word: HTMLElement): number | null {
  return word.getClientRects().length ? word.getBoundingClientRect().width : null;
}

function wholePrefix(el: HTMLElement, message: HTMLElement): number | null {
  const rects = el.getClientRects();
  if (rects.length !== 1) return null;
  const rect = rects[0]!;
  const rest = ownerDocument(el).createRange();
  rest.setStartAfter(el);
  rest.setEnd(message, message.childNodes.length);
  const next = Array.from(rest.getClientRects()).find((candidate) => candidate.width > 0);
  if (!next) return null;
  const middle = (next.top + next.bottom) / 2;
  return middle > rect.top && middle < rect.bottom ? rect.width : null;
}

type LineParts = {
  marks: HTMLElement;
  words: HTMLElement[];
  message?: HTMLElement;
  prefixes: HTMLElement[];
};

function lineParts(line: HTMLElement): LineParts | null {
  const marks = line.querySelector<HTMLElement>(marksPart);
  if (!marks) return null;
  const words = Array.from(marks.querySelectorAll<HTMLElement>(statusWord));
  if (!words.length) return null;
  const message = Array.from(line.children).find(
    (child): child is HTMLElement => child !== marks && child.querySelector(prefixPart) !== null,
  );
  const prefixes = message ? Array.from(message.querySelectorAll<HTMLElement>(prefixPart)) : [];
  return { marks, words, message, prefixes };
}

function unknownWidths(line: HTMLElement): { words: HTMLElement[]; messages: HTMLElement[] } {
  const parts = lineParts(line);
  if (!parts) return { words: [], messages: [] };
  const words = parts.words.filter((word) => shownWord(word) === null && keptWidth(word) === null);
  const { message } = parts;
  const cut =
    message &&
    parts.prefixes.some((el) => wholePrefix(el, message) === null && keptWidth(el) === null);
  return { words, messages: cut ? [message] : [] };
}

function readWhole(words: HTMLElement[], messages: HTMLElement[]) {
  if (!words.length && !messages.length) return;
  const touched = [...words, ...messages];
  const saved = touched.map((el) => el.getAttribute("style"));
  for (const word of words) word.style.display = "inline-flex";
  for (const message of messages) message.style.whiteSpace = "nowrap";
  for (const word of words) {
    const width = word.getBoundingClientRect().width;
    if (width > 0) keepWidth(word, width);
  }
  for (const message of messages) {
    for (const el of Array.from(message.querySelectorAll<HTMLElement>(prefixPart))) {
      keepWidth(el, el.getBoundingClientRect().width);
    }
  }
  touched.forEach((el, index) => {
    const style = saved[index];
    if (style === null || style === undefined) el.removeAttribute("style");
    else el.setAttribute("style", style);
  });
}

/** The width an `InboxItemLine` needs to show its statuses' words. */
function statusWordsNeed(line: HTMLElement): number | null {
  const parts = lineParts(line);
  if (!parts) return null;
  const { marks, words, message, prefixes } = parts;
  const view = ownerWindow(line);
  const lineGap = parseFloat(view.getComputedStyle(line).columnGap) || 0;
  const marksGap = parseFloat(view.getComputedStyle(marks).columnGap) || 0;
  const rem = parseFloat(view.getComputedStyle(ownerDocument(line).documentElement).fontSize);
  let marksWidth = 0;
  let items = 0;
  for (const child of Array.from(marks.children)) {
    if (child.matches(statusPart) || child.querySelector(statusPart)) continue;
    if (!child.getClientRects().length) continue;
    marksWidth += child.getBoundingClientRect().width;
    items += 1;
  }
  for (const word of words) {
    const shown = shownWord(word);
    if (shown !== null) keepWidth(word, shown);
    marksWidth += shown ?? keptWidth(word) ?? 0;
    items += 1;
  }
  let room = messageRoom.minRem * rem;
  if (message) {
    let prefix = 0;
    prefixes.forEach((el, index) => {
      const whole = wholePrefix(el, message);
      if (whole !== null) keepWidth(el, whole);
      prefix += whole ?? keptWidth(el) ?? 0;
      const style = view.getComputedStyle(el);
      if (index > 0) prefix += parseFloat(style.marginInlineStart) || 0;
      if (index < prefixes.length - 1) prefix += parseFloat(style.marginInlineEnd) || 0;
    });
    const fontSize = parseFloat(view.getComputedStyle(message).fontSize);
    room = Math.max(room, prefix + messageRoom.afterSenderEm * fontSize);
  }
  return lineGap + marksWidth + marksGap * (items - 1) + room;
}

function restWidth(line: HTMLElement): number {
  const width = line.getBoundingClientRect().width;
  const content = line.closest<HTMLElement>("[data-slot=inbox-item-content]");
  if (!content?.querySelector(":scope > [data-reveal=hover]")) return width;
  const view = ownerWindow(line);
  if (view.matchMedia("(pointer: coarse)").matches) return width;
  return width + (parseFloat(view.getComputedStyle(content).paddingRight) || 0);
}

type LineFit = {
  line: HTMLElement;
  view: Window & typeof globalThis;
  need: number | null;
  stale: boolean;
  statuses: number;
  disconnect: () => void;
};

function decidable(fit: LineFit): boolean {
  const { line } = fit;
  if (!line.isConnected || !line.getClientRects().length) return false;
  if (!fit.stale || line.hasAttribute(pixelAttribute)) return true;
  return !unknownWidths(line).words.length;
}

function decide(fit: LineFit): boolean {
  if (fit.stale) {
    fit.need = statusWordsNeed(fit.line);
    fit.stale = false;
  }
  return fit.need !== null && restWidth(fit.line) < fit.need;
}

type Queue = {
  soon: Set<LineFit>;
  frame: Set<LineFit>;
  microtask: boolean;
  animationFrame: number;
};
const queues = new WeakMap<Window, Queue>();

function flush(view: Window, fits: Set<LineFit>) {
  const due = Array.from(fits).filter(decidable);
  fits.clear();
  const unknown = due.filter((fit) => fit.stale).map((fit) => unknownWidths(fit.line));
  readWhole(
    unknown.flatMap((parts) => parts.words),
    unknown.flatMap((parts) => parts.messages),
  );
  const answers = due.map((fit) => {
    try {
      return decide(fit);
    } catch (error) {
      view.reportError(error);
      return null;
    }
  });
  due.forEach(({ line }, index) => {
    const pixel = answers[index];
    if (pixel === null || pixel === undefined) return;
    if (pixel !== line.hasAttribute(pixelAttribute)) line.toggleAttribute(pixelAttribute, pixel);
  });
}

function schedule(fit: LineFit, when: "soon" | "frame") {
  const { view } = fit;
  let queue = queues.get(view);
  if (!queue) {
    queue = { soon: new Set(), frame: new Set(), microtask: false, animationFrame: 0 };
    queues.set(view, queue);
  }
  if (when === "soon") {
    queue.frame.delete(fit);
    queue.soon.add(fit);
    if (queue.microtask) return;
    queue.microtask = true;
    view.queueMicrotask(() => {
      queue.microtask = false;
      flush(view, queue.soon);
    });
    return;
  }
  if (queue.soon.has(fit)) return;
  queue.frame.add(fit);
  if (queue.animationFrame) return;
  queue.animationFrame = view.requestAnimationFrame(() => {
    queue.animationFrame = 0;
    flush(view, queue.frame);
  });
}

const lineFits = new WeakMap<HTMLElement, LineFit>();

function connect(line: HTMLElement, view: Window & typeof globalThis): LineFit {
  const fit: LineFit = { line, view, need: null, stale: true, statuses: 0, disconnect: () => {} };
  const resize = new view.ResizeObserver(() => schedule(fit, "frame"));
  resize.observe(line);
  const changed = () => {
    fit.stale = true;
    schedule(fit, "frame");
  };
  const mutations = new view.MutationObserver(changed);
  mutations.observe(line, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "hidden"],
  });
  const doc = ownerDocument(line);
  fontGeneration(doc);
  doc.fonts?.addEventListener("loadingdone", changed);
  fit.disconnect = () => {
    const queue = queues.get(view);
    queue?.soon.delete(fit);
    queue?.frame.delete(fit);
    resize.disconnect();
    mutations.disconnect();
    doc.fonts?.removeEventListener("loadingdone", changed);
    line.removeAttribute(pixelAttribute);
  };
  return fit;
}

/** Keeps `data-status-pixel` on the line while its statuses do not fit. */
export function useInboxItemStatusRoom(part: MaybeRefOrGetter<HTMLElement | null | undefined>) {
  let release: (() => void) | undefined;

  const stop = watch(
    () => toValue(part),
    (partElement) => {
      release?.();
      release = undefined;
      const line = partElement?.closest<HTMLElement>("[data-slot=inbox-item-line]");
      const marks = line?.querySelector<HTMLElement>(marksPart);
      if (!line || !marks || !partElement || !marks.contains(partElement)) return;
      const view = ownerWindow(line);
      if (typeof view.ResizeObserver === "undefined") return;
      let fit = lineFits.get(line);
      if (!fit) {
        fit = connect(line, view);
        lineFits.set(line, fit);
      }
      const own = fit;
      own.statuses += 1;
      own.stale = true;
      schedule(own, "soon");
      release = () => {
        own.statuses -= 1;
        if (own.statuses > 0) {
          own.stale = true;
          schedule(own, "frame");
          return;
        }
        own.disconnect();
        lineFits.delete(line);
      };
    },
    { immediate: true, flush: "post" },
  );

  onBeforeUnmount(() => {
    stop();
    release?.();
  });
}
