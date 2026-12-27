import { afterEach, describe, expect, it, vi } from "vitest";
import { isProduction, isTestEnvironment } from "./env";

describe("runtime environment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("treats a missing process global as a browser runtime", () => {
    vi.stubGlobal("process", undefined);
    expect(isProduction()).toBe(false);
    expect(isTestEnvironment()).toBe(false);
  });

  it("does not assume process.env exists", () => {
    vi.stubGlobal("process", {});
    expect(isProduction()).toBe(false);
    expect(isTestEnvironment()).toBe(false);
  });
});
