import { ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useScrollAnchor } from "./use-scroll-anchor";

const rect = (top: number) => new DOMRect(0, top, 100, 10);

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("useScrollAnchor", () => {
  it("finds the row above the binary-search midpoint at the viewport top", () => {
    const scroller = document.createElement("div");
    const container = document.createElement("div");
    const rows = Array.from({ length: 10 }, (_, index) => {
      const row = document.createElement("div");
      row.getBoundingClientRect = () => rect(index * 10);
      container.append(row);
      return row;
    });
    scroller.append(container);
    document.body.append(scroller);
    vi.spyOn(scroller, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 35, 100, 100));
    const scrollBy = vi.fn();
    Object.defineProperty(scroller, "scrollBy", { value: scrollBy });

    const anchor = useScrollAnchor(ref(scroller), () => container);
    anchor.snapshot();

    rows[3]!.getBoundingClientRect = () => rect(55);
    anchor.restore();

    expect(scrollBy).toHaveBeenCalledWith(0, 25);
  });
});
