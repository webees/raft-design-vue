import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type DelegateModule = typeof import("./resize-observer-delegate");

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];

  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }
}

describe("resize observer delegate", () => {
  let module: DelegateModule;

  beforeEach(async () => {
    vi.resetModules();
    FakeResizeObserver.instances = [];
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    module = await import("./resize-observer-delegate");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns null without a ResizeObserver implementation", async () => {
    vi.resetModules();
    vi.stubGlobal("ResizeObserver", undefined);
    const withoutObserver = await import("./resize-observer-delegate");
    const delegate = withoutObserver.getResizeObserverDelegate();

    expect(delegate.ensureObserver()).toBeNull();
    expect(delegate.ensureObserver()).toBeNull();
  });

  it("creates one observer lazily and shares it across elements", () => {
    const delegate = module.getResizeObserverDelegate();

    expect(delegate.observer).toBeUndefined();
    expect(delegate.ensureObserver()).toBe(FakeResizeObserver.instances[0]);
    expect(delegate.ensureObserver()).toBe(delegate.observer);
    expect(FakeResizeObserver.instances).toHaveLength(1);
  });

  it("observes each element once and keeps the latest callback", () => {
    const delegate = module.getResizeObserverDelegate();
    const element = document.createElement("div");
    document.body.append(element);
    const first = vi.fn();
    const latest = vi.fn();

    delegate.observe(element, first);
    delegate.observe(element, latest);
    expect(delegate.observer?.observe).toHaveBeenCalledTimes(1);
    expect(delegate.observer?.observe).toHaveBeenCalledWith(element);

    delegate.callback([{ target: element } as unknown as ResizeObserverEntry]);
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it("ignores entries that are no longer parented and runs queued work once", () => {
    const delegate = module.getResizeObserverDelegate();
    const parented = document.createElement("div");
    document.body.append(parented);
    const orphan = document.createElement("div");
    const parentedCallback = vi.fn();
    const orphanCallback = vi.fn();
    const after = vi.fn();

    delegate.observe(parented, parentedCallback);
    delegate.observe(orphan, orphanCallback);
    delegate.runAfterEntries(after);
    delegate.runAfterEntries(after);
    delegate.callback([
      { target: parented } as unknown as ResizeObserverEntry,
      { target: orphan } as unknown as ResizeObserverEntry,
    ]);

    expect(parentedCallback).toHaveBeenCalledTimes(1);
    expect(orphanCallback).not.toHaveBeenCalled();
    expect(after).toHaveBeenCalledTimes(1);

    delegate.callback([]);
    expect(after).toHaveBeenCalledTimes(1);
  });

  it("stops observing only elements that were registered", () => {
    const delegate = module.getResizeObserverDelegate();
    const registered = document.createElement("div");
    const untouched = document.createElement("div");

    delegate.observe(registered, vi.fn());
    delegate.unobserve(registered);
    delegate.unobserve(untouched);

    expect(delegate.observer?.unobserve).toHaveBeenCalledTimes(1);
    expect(delegate.observer?.unobserve).toHaveBeenCalledWith(registered);
    expect(delegate.callbacksMap.has(registered)).toBe(false);
    expect(delegate.observedDomSet.has(registered)).toBe(false);

    delegate.observe(registered, vi.fn());
    expect(delegate.observer?.observe).toHaveBeenCalledTimes(2);
  });
});
