import { describe, expect, it } from "vitest";

import { tv } from "./tv";

describe("tv", () => {
  it("resolves conflicting classes across recipe and caller slots", () => {
    const recipe = tv({
      slots: {
        root: "inline-flex text-sm",
        item: "block",
      },
    });

    expect(recipe().root({ className: "hidden text-base" })).toBe("hidden text-base");
    expect(recipe().item({ className: "inline" })).toBe("inline");
  });
});
