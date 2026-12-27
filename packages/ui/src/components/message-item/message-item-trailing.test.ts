import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { observeTrailing, stampTrailingSlot } from "./message-item-trailing";

type ObserverRecord = {
  borderBoxSize?: ReadonlyArray<{ inlineSize: number }>;
  contentRect: { width: number };
  target: Element;
};

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  callback: (entries: ObserverRecord[]) => void;
  observed = new Set<Element>();
  disconnect = vi.fn();
  unobserve = vi.fn((target: Element) => this.observed.delete(target));
  observe = vi.fn((target: Element) => this.observed.add(target));

  constructor(callback: (entries: ObserverRecord[]) => void) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }

  emit(entries: ObserverRecord[]) {
    this.callback(entries);
  }
}

const disposers: Array<() => void> = [];
const frames = new Map<number, FrameRequestCallback>();

const flushFrame = () => {
  const entry = [...frames.entries()].at(-1);
  if (!entry) throw new Error("No animation frame was scheduled");
  frames.delete(entry[0]);
  entry[1](0);
};

const track = (slot: HTMLElement) => {
  const cleanup = observeTrailing(slot);
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cleanup();
  };
  disposers.push(dispose);
  return dispose;
};

const bodyWithSlot = (before: Element[]) => {
  const body = document.createElement("div");
  body.dataset.slot = "message-item-body";
  body.append(...before);
  const slot = document.createElement("span");
  slot.dataset.slot = "message-item-trailing";
  body.append(slot);
  document.body.append(body);
  return { body, slot };
};

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  frames.clear();
  FakeResizeObserver.instances = [];
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    const id = frames.size + 1;
    frames.set(id, callback);
    return id;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
    frames.delete(id);
  });
});

it("marks text blocks, list item paragraphs, lists, and blockquotes as the trailing line", () => {
  const { body, slot } = bodyWithSlot([]);
  const put = (...nodes: Element[]) => body.replaceChildren(...nodes, slot);

  put(document.createElement("table"));
  stampTrailingSlot(slot);
  expect(body.dataset.trailing).toBe("block");

  const list = document.createElement("ul");
  list.append(document.createElement("li"));
  put(list);
  stampTrailingSlot(slot);
  expect(body.dataset.trailing).toBe("line");

  list.replaceChildren(document.createElement("li"));
  list.firstElementChild?.append(document.createElement("div"));
  put(list);
  stampTrailingSlot(slot);
  expect(body.dataset.trailing).toBe("block");

  const item = document.createElement("li");
  const itemParagraph = document.createElement("p");
  item.append(itemParagraph);
  list.replaceChildren(item);
  put(list);
  stampTrailingSlot(slot);
  expect(itemParagraph.hasAttribute("data-trailing-line")).toBe(true);
  expect(body.dataset.trailing).toBe("line");

  const quote = document.createElement("blockquote");
  quote.append(itemParagraph);
  put(quote);
  stampTrailingSlot(slot);
  expect(itemParagraph.hasAttribute("data-trailing-line")).toBe(true);
  expect(body.dataset.trailing).toBe("line");

  const paragraph = document.createElement("p");
  put(quote, paragraph);
  stampTrailingSlot(slot);
  expect(itemParagraph.hasAttribute("data-trailing-line")).toBe(false);
  expect(paragraph.hasAttribute("data-trailing-line")).toBe(true);
  expect(body.dataset.trailing).toBe("line");
});

it("unwraps plain layout divs and skips non-block nodes before the slot", () => {
  const before = document.createElement("div");
  const line = document.createElement("p");
  before.append(line);
  const ignored = document.createElement("custom-tag");
  const { body, slot } = bodyWithSlot([before, ignored]);
  track(slot);
  expect(line.hasAttribute("data-trailing-line")).toBe(true);
  expect(body.dataset.trailing).toBe("line");
});

it("updates the last-line stamp and width when observed geometry changes", () => {
  const first = document.createElement("p");
  const second = document.createElement("h2");
  const { body, slot } = bodyWithSlot([first]);
  const dispose = track(slot);
  expect(first.hasAttribute("data-trailing-line")).toBe(true);
  const observer = FakeResizeObserver.instances[0]!;
  expect(Array.from(observer.observed)).toEqual([slot, body]);

  observer.emit([
    { contentRect: { width: 30 }, target: slot },
    { borderBoxSize: [{ inlineSize: 41 }], contentRect: { width: 30 }, target: body },
    { contentRect: { width: 99 }, target: document.createElement("div") },
    { contentRect: { width: 99 }, target: body },
  ]);
  expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);

  body.replaceChildren(first, second, slot);
  observer.emit([{ contentRect: { width: 0 }, target: body }]);
  flushFrame();
  expect(first.hasAttribute("data-trailing-line")).toBe(false);
  expect(second.hasAttribute("data-trailing-line")).toBe(true);
  expect(body.dataset.trailing).toBe("line");
  expect(body.style.getPropertyValue("--message-trailing-width")).toBe("38px");

  observer.emit([{ contentRect: { width: 0 }, target: body }]);
  flushFrame();
  expect(body.dataset.trailing).toBe("line");
  dispose();
  expect(observer.unobserve).toHaveBeenCalledWith(slot);
  expect(observer.unobserve).toHaveBeenCalledWith(body);
  expect(observer.disconnect).toHaveBeenCalledOnce();
  expect(body.hasAttribute("data-trailing")).toBe(false);
  expect(body.style.getPropertyValue("--message-trailing-width")).toBe("");
});

it("cancels an idle frame, skips a detached slot stamp, and tolerates a missing observer", () => {
  const before = document.createElement("p");
  const { body, slot } = bodyWithSlot([before]);
  const observer = track(slot);
  const fake = FakeResizeObserver.instances[0]!;
  fake.emit([{ contentRect: { width: 12 }, target: slot }]);
  expect(frames).toHaveLength(1);
  flushFrame();
  expect(body.style.getPropertyValue("--message-trailing-width")).toBe("20px");
  slot.remove();
  fake.emit([{ contentRect: { width: 0 }, target: body }]);
  expect(frames).toHaveLength(1);
  flushFrame();
  fake.emit([{ contentRect: { width: 12 }, target: body }]);
  expect(frames).toHaveLength(1);
  observer();
  expect(window.cancelAnimationFrame).toHaveBeenCalled();

  vi.stubGlobal("ResizeObserver", undefined);
  const detached = document.createElement("span");
  const cleanup = track(detached);
  expect(cleanup()).toBeUndefined();
});
