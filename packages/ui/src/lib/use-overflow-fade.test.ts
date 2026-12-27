import { describe, expect, it, vi } from "vitest";

import { useOverflowFade } from "./use-overflow-fade";

describe("useOverflowFade", () => {
  it("fades only while overflow exists and forwards every edge change", () => {
    const onChange = vi.fn();
    const { fade, onEdgeChange } = useOverflowFade(onChange);

    expect(fade.value).toBe(false);
    onEdgeChange({ top: false, right: false, bottom: false, left: false });
    expect(fade.value).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith({
      top: false,
      right: false,
      bottom: false,
      left: false,
    });

    onEdgeChange({ top: true, right: true, bottom: true, left: true });
    expect(fade.value).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("treats an overflow edge on any axis as fading without a listener", () => {
    const { fade, onEdgeChange } = useOverflowFade();
    onEdgeChange({ top: true, right: false, bottom: true, left: true });
    expect(fade.value).toBe(true);
    onEdgeChange({ top: true, right: true, bottom: true, left: false });
    expect(fade.value).toBe(true);
    onEdgeChange({ top: true, right: true, bottom: true, left: true });
    expect(fade.value).toBe(false);
  });
});
