import { nextTick, reactive } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  dragListStrategy,
  moveBetweenLists,
  placeInList,
  useDragAnnouncer,
  useDragLists,
  type DragListsItems,
  type UseDragListsOptions,
} from "./drag-lists";

type List = "a" | "b";
type Items = DragListsItems<List>;

describe("drag list helpers", () => {
  it("moves between lists and within a list without mutating the input", () => {
    const items: Items = { a: ["1", "2"], b: ["3"] };
    expect(moveBetweenLists(items, "a", "b", "1", 0)).toEqual({
      a: ["2"],
      b: ["1", "3"],
    });
    expect(moveBetweenLists(items, "a", "a", "1", 1)).toEqual({
      a: ["2", "1"],
      b: ["3"],
    });
    expect(moveBetweenLists(items, "a", "b", "1", 99)).toEqual({
      a: ["2"],
      b: ["3", "1"],
    });
    expect(items).toEqual({ a: ["1", "2"], b: ["3"] });
  });

  it("resolves the origin list and returns the input when the item is missing", () => {
    const items: Items = { a: ["1"], b: ["2"] };
    expect(placeInList(items, "1", "b", 0, ["a", "b"])).toEqual({
      a: [],
      b: ["1", "2"],
    });
    expect(placeInList(items, "1", "a", 0, ["a", "b"])).toEqual({
      a: ["1"],
      b: ["2"],
    });
    expect(placeInList(items, "missing", "b", 0, ["a", "b"])).toBe(items);
  });

  it("computes the vertical dnd-kit strategy transform", () => {
    const rects = [
      { initial: { height: 40 }, translated: { height: 40 } },
      { initial: { height: 20 }, translated: { height: 30 } },
      { initial: { height: 10 }, translated: { height: 10 } },
    ];
    const base = { activeIndex: 0, index: 0, overIndex: 2, rects };
    expect(dragListStrategy({ ...base, index: -1 })).toBeNull();
    expect(dragListStrategy({ ...base, overIndex: -1 })).toBeNull();
    expect(dragListStrategy({ ...base, overIndex: 0 })).toBeNull();
    expect(dragListStrategy({ ...base, index: 0 })).toBeNull();
    expect(dragListStrategy({ ...base, index: 2 })).toEqual({ x: 0, y: -40, scaleX: 1, scaleY: 1 });
    expect(dragListStrategy({ ...base, index: 1 })).toEqual({ x: 0, y: -40, scaleX: 1, scaleY: 1 });
    expect(dragListStrategy({ ...base, index: 3 })).toBeNull();
    expect(dragListStrategy({ ...base, activeIndex: -1, index: 1 })).toBeNull();
    expect(dragListStrategy({ ...base, activeIndex: 1, overIndex: 0, index: 0 })).toEqual({
      x: 0,
      y: 30,
      scaleX: 1,
      scaleY: 1,
    });
    expect(dragListStrategy({ ...base, activeIndex: 1, overIndex: 0, index: 2 })).toBeNull();
  });
});

const makeOptions = (overrides: Partial<UseDragListsOptions<List>> = {}) =>
  reactive({
    lists: ["a", "b"] as readonly List[],
    items: { a: ["1", "2"], b: ["3"] } as Items,
    onItemsChange: vi.fn(),
    listName: (list: List) => `List ${list.toUpperCase()}`,
    itemName: (id: string) => `Item ${id}`,
    announce: vi.fn(),
    ...overrides,
  } satisfies UseDragListsOptions<List>);

describe("useDragLists", () => {
  it("starts a drag and announces the home place", () => {
    const options = makeOptions();
    const lists = useDragLists(options);
    expect(lists.start("missing")).toBeUndefined();
    expect(lists.activeId.value).toBeNull();
    expect(options.announce).not.toHaveBeenCalled();

    lists.start("1");
    expect(lists.activeId.value).toBe("1");
    expect(lists.origin.value).toEqual({ list: "a", index: 0 });
    expect(options.announce).toHaveBeenCalledWith(
      "Picked up Item 1. Over List A, position 1 of 2.",
    );
  });

  it("ignores moves without an active item", () => {
    const options = makeOptions();
    const lists = useDragLists(options);
    lists.over("1", "b", 0);
    expect(options.announce).not.toHaveBeenCalled();
    expect(options.onItemsChange).not.toHaveBeenCalled();
  });

  it("moves across lists, announces the destination and drops", () => {
    const options = makeOptions();
    const lists = useDragLists(options);
    lists.start("1");
    lists.over("1", "b", 0);
    expect(options.onItemsChange).toHaveBeenLastCalledWith({ a: ["2"], b: ["1", "3"] });
    expect(options.announce).toHaveBeenLastCalledWith("Over List B, position 1 of 2.");
    expect(lists.refusal.value).toBeNull();
    lists.end();
    expect(options.announce).toHaveBeenLastCalledWith("Dropped Item 1 in List B, position 1 of 2.");
    expect(lists.activeId.value).toBeNull();
  });

  it("refuses a move, restores the snapshot and reports the refused drop", () => {
    const options = makeOptions({
      refuse: (_from: List, to: List) => (to === "b" ? "Locked" : null),
    });
    const lists = useDragLists(options);
    lists.start("1");
    lists.over("1", "b", 0);
    expect(lists.refusal.value).toEqual({ list: "b", reason: "Locked" });
    expect(options.announce).toHaveBeenLastCalledWith("Item 1 can't go to List B. Locked");
    expect(options.onItemsChange).toHaveBeenLastCalledWith({ a: ["1", "2"], b: ["3"] });
    lists.end();
    expect(options.announce).toHaveBeenLastCalledWith(
      "Locked. Cancelled. Item 1 is back in List A, position 1 of 2.",
    );
    expect(lists.refusal.value).toBeNull();
    lists.end();
    expect(options.announce).toHaveBeenCalledTimes(3);
  });

  it("cancels a drag, restores the snapshot and tolerates a missing item", async () => {
    const options = makeOptions();
    const lists = useDragLists(options);
    lists.cancel();
    expect(options.announce).not.toHaveBeenCalled();

    lists.start("1");
    lists.over("1", "a", 1);
    lists.cancel();
    expect(options.onItemsChange).toHaveBeenLastCalledWith({ a: ["1", "2"], b: ["3"] });
    expect(options.announce).toHaveBeenLastCalledWith(
      "Cancelled. Item 1 is back in List A, position 1 of 2.",
    );

    lists.start("1");
    options.items = { a: ["2"], b: ["3"] };
    await nextTick();
    lists.over("1", "b", 0);
    expect(options.announce).toHaveBeenLastCalledWith(
      "Picked up Item 1. Over List A, position 1 of 2.",
    );
    lists.end();
    expect(options.announce).toHaveBeenLastCalledWith("Cancelled. Item 1 is back.");
  });

  it("suppresses empty and duplicate announcements", () => {
    const announcer = useDragAnnouncer();
    announcer.announce("");
    expect(announcer.message.value).toBe("");
    announcer.announce("Picked up.");
    expect(announcer.message.value).toBe("Picked up.");
    announcer.announce("Picked up.");
    expect(announcer.message.value).toBe("Picked up.");
    announcer.announce("Dropped.");
    expect(announcer.message.value).toBe("Dropped.");
  });
});
