import { afterEach, describe, expect, it, vi } from "vitest";

import { observeTruncation } from "./truncation";

describe("observeTruncation", () => {
  afterEach(() => {
    vi.useRealTimers();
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
});
