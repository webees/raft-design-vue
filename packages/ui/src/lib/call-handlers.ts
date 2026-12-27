/** Invokes one listener or a Vue-merged listener array in source order. */
export function callHandlers(handlers: unknown, event: Event): void {
  if (Array.isArray(handlers)) {
    for (const handler of handlers) callHandlers(handler, event);
  } else if (typeof handlers === "function") {
    handlers(event);
  }
}
