import { cdp } from "vitest/browser";

export interface HeapUsage {
  usedSize: number;
  totalSize: number;
}

export interface EventAudit {
  active: () => string[];
  stop: () => void;
}

export function percentile(values: number[], fraction: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.max(0, Math.ceil(sorted.length * fraction) - 1);
  return sorted[index] ?? 0;
}

export function median(values: number[]): number {
  return percentile(values, 0.5);
}

export function frame(): Promise<number> {
  return new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
}

export async function collectHeap(): Promise<HeapUsage> {
  const session = cdp();
  await session.send("HeapProfiler.enable");
  await session.send("HeapProfiler.collectGarbage");
  return (await session.send("Runtime.getHeapUsage")) as HeapUsage;
}

export function auditEventListeners(): EventAudit {
  const prototype = EventTarget.prototype;
  const originalAdd = prototype.addEventListener;
  const originalRemove = prototype.removeEventListener;
  const ids = new Map<EventListenerOrEventListenerObject, number>();
  const active = new Map<EventTarget, Set<string>>();
  let nextId = 1;

  const keyFor = (
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): string => {
    let id = ids.get(listener);
    if (id === undefined) {
      id = nextId;
      nextId += 1;
      ids.set(listener, id);
    }
    const capture = typeof options === "boolean" ? options : Boolean(options?.capture);
    return `${type}:${capture ? "capture" : "bubble"}:${id}`;
  };

  prototype.addEventListener = function (
    this: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ) {
    const skip =
      typeof options === "object" && (options.once === true || options.signal !== undefined);
    if (listener !== null && !skip) {
      const keys = active.get(this) ?? new Set<string>();
      keys.add(keyFor(type, listener, options));
      active.set(this, keys);
    }
    return originalAdd.call(this, type, listener, options);
  } as typeof prototype.addEventListener;

  prototype.removeEventListener = function (
    this: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ) {
    if (listener !== null) {
      const keys = active.get(this);
      keys?.delete(keyFor(type, listener, options));
      if (keys?.size === 0) active.delete(this);
    }
    return originalRemove.call(this, type, listener, options);
  } as typeof prototype.removeEventListener;

  return {
    active: () =>
      [...active]
        .filter(
          ([target]) =>
            target === window ||
            target === document ||
            (target instanceof Node && target.isConnected),
        )
        .flatMap(([target, keys]) => {
          const label =
            target instanceof Element
              ? `${target.tagName.toLowerCase()}[${target.getAttribute("data-slot") ?? ""}]`
              : target.constructor.name;
          return [...keys].map((key) => `${label}:${key}`);
        }),
    stop: () => {
      prototype.addEventListener = originalAdd;
      prototype.removeEventListener = originalRemove;
      active.clear();
      ids.clear();
    },
  };
}
