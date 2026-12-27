import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
  Reflect.deleteProperty(window.navigator, "platform");
  Reflect.deleteProperty(window.navigator, "maxTouchPoints");
  Reflect.deleteProperty(window, "MSStream");
});

describe("VirtualList platform detection", () => {
  it("detects iPadOS, coarse pointers and Chrome wheel scaling", async () => {
    Object.defineProperties(window.navigator, {
      maxTouchPoints: { configurable: true, value: 5 },
      platform: { configurable: true, value: "MacIntel" },
    });
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    vi.stubGlobal("chrome", {});
    vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);

    const platform = await import("./virtual-list-platform");

    expect(platform.isIOS).toBe(true);
    expect(platform.isCoarsePointer()).toBe(true);
    expect(platform.getWheelDeltaScale()).toBe(2);
    expect(platform.getWheelDeltaScale()).toBe(2);
  });

  it("rejects iOS when Microsoft streaming is present and falls back outside Chrome", async () => {
    Object.defineProperties(window.navigator, {
      maxTouchPoints: { configurable: true, value: 5 },
      platform: { configurable: true, value: "iPhone" },
    });
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false })),
    );
    Object.defineProperty(window, "MSStream", {
      configurable: true,
      value: {},
    });

    const platform = await import("./virtual-list-platform");

    expect(platform.isIOS).toBe(false);
    expect(platform.isCoarsePointer()).toBe(false);
    expect(platform.getWheelDeltaScale()).toBe(1);
  });

  it("treats a DOM without matchMedia as a fine pointer", async () => {
    Reflect.deleteProperty(window, "matchMedia");

    const platform = await import("./virtual-list-platform");

    expect(platform.isCoarsePointer()).toBe(false);
  });
});
