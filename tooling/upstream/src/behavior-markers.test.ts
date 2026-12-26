import { describe, expect, it } from "bun:test";
import { behaviorDiffExitCode, behaviorMarkers } from "./behavior-markers";

describe("behaviorMarkers", () => {
  it("recognizes window access through ownerDocument and ownerWindow wrappers", () => {
    const markers = behaviorMarkers(`
      const view = element.ownerDocument.defaultView;
      const media = ownerWindow(element).matchMedia("(pointer: fine)");
    `);

    expect(markers.window).toBeGreaterThan(0);
  });

  it("recognizes owner-window observer constructors and aliases", () => {
    const markers = behaviorMarkers(`
      const view = ownerWindow(element);
      const ResizeObserverCtor = view.ResizeObserver;
      new view.MutationObserver(callback);
      new ResizeObserverCtor(callback);
    `);

    expect(markers.observers).toBe(2);
  });

  it("recognizes prefixed timers and animation frames", () => {
    const markers = behaviorMarkers(`
      view.setTimeout(run, 10);
      window.requestAnimationFrame(run);
    `);

    expect(markers.timers).toBe(1);
    expect(markers.raf).toBe(1);
  });

  it("fails check mode only when behavior findings remain", () => {
    expect(behaviorDiffExitCode(true, 1)).toBe(1);
    expect(behaviorDiffExitCode(true, 0)).toBe(0);
    expect(behaviorDiffExitCode(false, 1)).toBe(0);
  });
});
