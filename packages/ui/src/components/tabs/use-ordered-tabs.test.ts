import { describe, expect, it } from "vitest";

import { reconcileTabOrder, useOrderedTabs } from "./use-ordered-tabs";

const items = [
  { id: "one", label: "One" },
  { id: "two", label: "Two" },
  { id: "three", label: "Three" },
];

describe("ordered tabs", () => {
  it("keeps stored order, removes stale ids and appends new tabs", () => {
    expect(reconcileTabOrder(items, ["three", "missing", "one", "three"])).toEqual([
      items[2],
      items[0],
      items[1],
    ]);
  });

  it("returns a reader that evaluates current items and order", () => {
    const currentItems = [...items];
    const currentOrder = ["three"];
    const read = useOrderedTabs(
      () => currentItems,
      () => currentOrder,
    );

    expect(read().map((item) => item.id)).toEqual(["three", "one", "two"]);
    currentOrder.splice(0, 1, "two", "three");
    expect(read().map((item) => item.id)).toEqual(["two", "three", "one"]);
  });
});
