import { afterEach, describe, expect, it, vi } from "vitest";

import { measureContent, measureElement, observeTruncation, readNow } from "./truncation";

const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({}),
  }) as DOMRect;

describe("observeTruncation", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it("cancels pending work when its last target is removed", () => {
    vi.useFakeTimers();
    const element = document.createElement("span");
    document.body.append(element);
    const commit = vi.fn();
    const stop = observeTruncation({
      observe: () => [element],
      watch: () => element,
      read: () => true,
      commit,
    });

    stop();
    vi.runAllTimers();

    expect(commit).not.toHaveBeenCalled();
  });

  it("commits once when a pending target stays mounted", () => {
    vi.useFakeTimers();
    const element = document.createElement("span");
    document.body.append(element);
    const commit = vi.fn();
    const stop = observeTruncation({
      observe: () => [element],
      watch: () => element,
      read: () => true,
      commit,
    });

    vi.runAllTimers();
    stop();

    expect(commit).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("drives observers and animation frames from the target's own window", () => {
    const observe = vi.fn();
    const frames: FrameRequestCallback[] = [];
    const view = {
      ResizeObserver: class {
        observe = observe;
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
      MutationObserver: class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
      requestAnimationFrame: vi.fn((callback: FrameRequestCallback) => {
        frames.push(callback);
        return 7;
      }),
      cancelAnimationFrame: vi.fn(),
      document: {
        fonts: { addEventListener: vi.fn() },
      },
    };
    const element = {
      nodeType: 1,
      ownerDocument: { defaultView: view },
    } as unknown as Element;
    const commit = vi.fn();

    const stop = observeTruncation({
      observe: () => [element],
      watch: () => element,
      read: () => true,
      commit,
    });

    expect(view.requestAnimationFrame).toHaveBeenCalledOnce();
    expect(observe).toHaveBeenCalledWith(element);
    expect(commit).not.toHaveBeenCalled();
    frames[0]?.(0);
    expect(commit).toHaveBeenCalledExactlyOnceWith(true);
    stop();
  });

  it("restores isolation when a batched read throws", () => {
    vi.useFakeTimers();
    const element = document.createElement("span");
    document.body.append(element);
    const restore = vi.fn();
    const commit = vi.fn();
    const stop = observeTruncation({
      observe: () => [element],
      watch: () => element,
      isolate: () => restore,
      read: () => {
        throw new Error("measurement failed");
      },
      commit,
    });

    expect(() => vi.runAllTimers()).toThrow("measurement failed");
    expect(restore).toHaveBeenCalledOnce();
    expect(commit).not.toHaveBeenCalled();
    stop();
  });
});

describe("truncation measurement", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("measures element text against its content box", () => {
    const element = document.createElement("div");
    document.body.append(element);
    element.getBoundingClientRect = () => rect(0, 0, 100, 20);
    const range = {
      selectNodeContents: vi.fn(),
      getClientRects: () => [rect(0, 0, 120, 10)],
    };
    vi.spyOn(document, "createRange").mockReturnValue(range as unknown as Range);

    expect(measureElement(element)).toBe(true);
    expect(range.selectNodeContents).toHaveBeenCalledWith(element);
    range.getClientRects = () => [rect(10, 0, 80, 10)];
    expect(measureElement(element)).toBe(false);
    range.getClientRects = () => [rect(10, 19, 10, 4)];
    expect(measureElement(element)).toBe(true);

    element.getBoundingClientRect = () => rect(0, 0, 0, 0);
    expect(measureElement(element)).toBeUndefined();
    element.remove();
    expect(measureElement(element)).toBeUndefined();
  });

  it("measures rendered content beside a connected text element", () => {
    const text = document.createElement("span");
    const content = document.createElement("span");
    document.body.append(text);
    text.getBoundingClientRect = () => rect(0, 0, 100, 20);
    content.getClientRects = () => [rect(0, 0, 110, 10)] as unknown as DOMRectList;

    expect(measureContent(text, content)).toBe(true);
    content.getClientRects = () => [rect(0, 0, 90, 10)] as unknown as DOMRectList;
    expect(measureContent(text, content)).toBe(false);
    text.remove();
    expect(measureContent(text, content)).toBeUndefined();
  });

  it("restores isolation even when a direct read fails", () => {
    const restore = vi.fn();
    const target = {
      observe: () => [],
      watch: () => null,
      isolate: () => restore,
      read: () => {
        throw new Error("failed");
      },
      commit: vi.fn(),
    };
    expect(() => readNow(target)).toThrow("failed");
    expect(restore).toHaveBeenCalledOnce();
  });

  it("reads a target directly when it needs no isolation", () => {
    const read = vi.fn(() => true);
    expect(readNow({ observe: () => [], watch: () => null, read, commit: vi.fn() })).toBe(true);
    expect(read).toHaveBeenCalledOnce();
  });

  it("ignores zero-sized fragments and accepts a measurement before a box exists", () => {
    const element = document.createElement("span");
    document.body.append(element);
    element.getBoundingClientRect = () => rect(0, 0, 100, 20);
    vi.spyOn(document, "createRange").mockReturnValue({
      selectNodeContents: vi.fn(),
      getClientRects: () => [rect(0, 0, 0, 0), rect(10, 0, 40, 16)],
    } as unknown as Range);
    expect(measureElement(element)).toBe(false);

    const detached = document.createElement("span");
    expect(measureElement(detached)).toBeUndefined();
    expect(measureContent(element, element)).toBe(false);
  });

  it("returns a no-op for empty targets and when the global window is unavailable", () => {
    expect(
      observeTruncation({
        observe: () => [],
        watch: () => null,
        read: () => true,
        commit: vi.fn(),
      })(),
    ).toBeUndefined();

    const realWindow = globalThis.window;
    try {
      const element = document.createElement("span");
      document.body.append(element);
      vi.stubGlobal("window", undefined);
      const stop = observeTruncation({
        observe: () => [element],
        watch: () => element,
        read: () => true,
        commit: vi.fn(),
      });
      expect(typeof stop).toBe("function");
      stop();
    } finally {
      vi.stubGlobal("window", realWindow);
    }
  });

  it("tolerates views without observers, fonts or animation frames", () => {
    const view = { document: {} };
    const element = {
      ownerDocument: { defaultView: view },
      isConnected: true,
    } as unknown as Element;
    const commit = vi.fn();
    const stop = observeTruncation({
      observe: () => [element],
      watch: () => null,
      read: () => true,
      commit,
    });
    stop();
    expect(commit).not.toHaveBeenCalled();
  });

  it("uses window observers and reloads every target after fonts load", () => {
    const observed = vi.fn();
    const fontListeners: (() => void)[] = [];
    const frameCallbacks: FrameRequestCallback[] = [];
    const view = {
      ResizeObserver: class {
        observe = observed;
        unobserve = vi.fn();
      },
      MutationObserver: class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
      document: {
        fonts: {
          addEventListener: (_type: string, callback: () => void) => fontListeners.push(callback),
        },
      },
      requestAnimationFrame: (callback: FrameRequestCallback) => {
        frameCallbacks.push(callback);
        return frameCallbacks.length;
      },
    };
    const element = {
      ownerDocument: { defaultView: view },
      isConnected: true,
    } as unknown as Element;
    const commit = vi.fn();
    const stop = observeTruncation({
      observe: () => [element],
      watch: () => element,
      read: () => true,
      commit,
    });
    fontListeners[0]?.();
    frameCallbacks.at(-1)?.(0);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(observed).toHaveBeenCalledWith(element);
    stop();
  });

  it("measures elements without a defaultView and skips text with no box", () => {
    const content = {
      nodeType: 1,
      isConnected: true,
      getBoundingClientRect: () => rect(0, 0, 0, 0),
    } as unknown as Element;
    expect(measureContent(content, content)).toBeUndefined();

    const range = { selectNodeContents: vi.fn(), getClientRects: () => [rect(10, 5, 30, 10)] };
    const element = {
      nodeType: 1,
      isConnected: true,
      getBoundingClientRect: () => rect(0, 0, 100, 20),
      ownerDocument: { defaultView: null, createRange: () => range },
    } as unknown as Element;
    expect(measureElement(element)).toBe(false);
  });

  it("routes subtree mutation records to the watched ancestor", () => {
    let notify: ((records: MutationRecord[]) => void) | undefined;
    const frames: FrameRequestCallback[] = [];
    const view = {
      ResizeObserver: class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
      MutationObserver: class {
        observe = vi.fn();
        disconnect = vi.fn();
        constructor(callback: (records: MutationRecord[]) => void) {
          notify = callback;
        }
      },
      requestAnimationFrame: vi.fn((callback: FrameRequestCallback) => {
        frames.push(callback);
        return frames.length;
      }),
      cancelAnimationFrame: vi.fn(),
      document: { fonts: undefined },
    };
    const watched = {
      nodeType: 1,
      ownerDocument: { defaultView: view },
    } as unknown as Element;
    const child = { nodeType: 1, parentNode: watched } as unknown as Node;
    const commit = vi.fn();
    const stop = observeTruncation({
      observe: () => [watched],
      watch: () => watched,
      read: () => true,
      commit,
    });
    frames.shift()?.(0);
    notify?.([
      { target: child } as MutationRecord,
      { target: { parentNode: null } as unknown as Node } as MutationRecord,
    ]);
    expect(frames.length).toBeGreaterThan(0);
    frames.shift()?.(0);
    expect(commit).toHaveBeenCalledTimes(2);
    stop();
  });
});
