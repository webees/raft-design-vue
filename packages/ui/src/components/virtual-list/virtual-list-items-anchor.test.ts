import { describe, expect, it } from "vitest";

import { FenwickTree } from "./fenwick-tree";
import { findItemsAnchor, getAnchoredRange } from "./virtual-list-items-anchor";

type Row = { key: string; size: number };

function tree(rows: readonly Row[]) {
  const sizes = new FenwickTree(rows.length, 40);
  rows.forEach((row, index) => {
    sizes.add(index, row.size - 40);
  });
  return sizes;
}

const keyOf = (row: Row) => row.key;

describe("findItemsAnchor", () => {
  const rows: Row[] = [
    { key: "edge", size: 40 },
    { key: "gone", size: 40 },
    { key: "keep", size: 40 },
    { key: "after", size: 40 },
  ];

  it("returns the row at the view top and its reordered index", () => {
    const reordered = [rows[2]!, rows[0]!, rows[1]!, rows[3]!];
    expect(
      findItemsAnchor({
        prevItems: rows,
        prevTree: tree(rows),
        prevPrependIndexes: [0],
        nextItems: reordered,
        getKey: keyOf,
        top: 70,
      }),
    ).toEqual({
      key: "gone",
      delta: 30,
      index: 2,
      prependIndexes: [1],
    });
  });

  it("passes over rejected and removed rows, then maps surviving prepends", () => {
    const next = [rows[3]!, { key: "new", size: 40 }, rows[2]!, rows[0]!];
    expect(
      findItemsAnchor({
        prevItems: rows,
        prevTree: tree(rows),
        prevPrependIndexes: [1, 3],
        nextItems: next,
        getKey: keyOf,
        canAnchor: (row) => row.key === "keep",
        top: 0,
      }),
    ).toEqual({
      key: "keep",
      delta: -80,
      index: 2,
      prependIndexes: [0],
    });
  });

  it("clamps the search position to the list and returns null when nothing remains", () => {
    const next = [rows[0]!];
    expect(
      findItemsAnchor({
        prevItems: rows,
        prevTree: tree(rows),
        prevPrependIndexes: [],
        nextItems: next,
        getKey: keyOf,
        top: -50,
      }),
    )?.toMatchObject({ key: "edge", delta: -50 });
    expect(
      findItemsAnchor({
        prevItems: rows,
        prevTree: tree(rows),
        prevPrependIndexes: [],
        nextItems: next,
        getKey: keyOf,
        top: 1000,
      }),
    ).toBeNull();
    expect(
      findItemsAnchor({
        prevItems: [],
        prevTree: tree([]),
        prevPrependIndexes: [],
        nextItems: next,
        getKey: keyOf,
        top: 0,
      }),
    ).toBeNull();
  });
});

describe("getAnchoredRange", () => {
  it("preserves the rendered span and clamps it to the item count", () => {
    expect(getAnchoredRange(2, 7, 4, 10)).toEqual([4, 9]);
    expect(getAnchoredRange(2, 7, 8, 10)).toEqual([8, 9]);
    expect(getAnchoredRange(0, 3, 4, 5)).toEqual([4, 4]);
  });

  it("keeps an empty rendered range empty at the anchor", () => {
    expect(getAnchoredRange(5, 4, 2, 10)).toEqual([2, 1]);
  });
});
