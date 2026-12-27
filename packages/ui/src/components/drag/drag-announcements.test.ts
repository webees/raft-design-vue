import { describe, expect, it } from "vitest";
import {
  DEFAULT_DRAG_MESSAGES,
  SILENT_DRAG_ANNOUNCEMENTS,
  createDragAnnouncements,
  dragInstructions,
  dragMessages,
  type DragAnnouncementSource,
} from "./drag-announcements";

describe("drag announcement messages", () => {
  it("describes an empty place, position-only, count-only and combined places", () => {
    expect(DEFAULT_DRAG_MESSAGES.pickedUp({ name: "Card" })).toBe("Picked up Card.");
    expect(DEFAULT_DRAG_MESSAGES.pickedUp({ name: "Card", place: "Board" })).toBe(
      "Picked up Card. Over Board.",
    );
    expect(DEFAULT_DRAG_MESSAGES.pickedUp({ name: "Card", position: 2 })).toBe(
      "Picked up Card. Over position 2.",
    );
    expect(
      DEFAULT_DRAG_MESSAGES.pickedUp({ name: "Card", place: "Board", position: 2, count: 5 }),
    ).toBe("Picked up Card. Over Board, position 2 of 5.");
    expect(DEFAULT_DRAG_MESSAGES.pickedUp({ name: "Card", place: "Board", position: 1 })).toBe(
      "Picked up Card. Over Board, position 1.",
    );
    expect(
      DEFAULT_DRAG_MESSAGES.pickedUp({ name: "Card", place: "Board", position: 1, count: 1 }),
    ).toBe("Picked up Card. Over Board, position 1 of 1.");
  });

  it("describes over, dropped, cancelled and refused announcements", () => {
    expect(
      DEFAULT_DRAG_MESSAGES.over({ name: "Card", place: "Board", position: 1, count: 3 }),
    ).toBe("Over Board, position 1 of 3.");
    expect(DEFAULT_DRAG_MESSAGES.over({ name: "Card", place: "" })).toBe("Over .");
    expect(DEFAULT_DRAG_MESSAGES.notOver({ name: "Card" })).toBe(
      "Not over a place. Dropping now cancels.",
    );
    expect(
      DEFAULT_DRAG_MESSAGES.refused({ name: "Card", place: "Trash", reason: "It is locked" }),
    ).toBe("Card can't go to Trash. It is locked");
    expect(DEFAULT_DRAG_MESSAGES.dropped({ name: "Card", place: "Board" })).toBe(
      "Dropped Card in Board.",
    );
    expect(DEFAULT_DRAG_MESSAGES.cancelled({ name: "Card", place: "Board" })).toBe(
      "Cancelled. Card is back in Board.",
    );
    expect(DEFAULT_DRAG_MESSAGES.cancelled({ name: "Card" })).toBe("Cancelled. Card is back.");
  });

  it("adds a sentence end to a refused drop reason only when missing", () => {
    expect(DEFAULT_DRAG_MESSAGES.refusedDrop({ name: "Card", reason: "It is locked" })).toBe(
      "It is locked. Cancelled. Card is back.",
    );
    expect(
      DEFAULT_DRAG_MESSAGES.refusedDrop({ name: "Card", place: "Board", reason: "It is locked." }),
    ).toBe("It is locked. Cancelled. Card is back in Board.");
    expect(DEFAULT_DRAG_MESSAGES.refusedDrop({ name: "Card", reason: "Wait!" })).toBe(
      "Wait! Cancelled. Card is back.",
    );
  });

  it("merges partial overrides and exposes instructions", () => {
    expect(dragMessages()).toBe(DEFAULT_DRAG_MESSAGES);
    const custom = dragMessages({ instructions: "Move it", notOver: () => "Nope" });
    expect(custom.instructions).toBe("Move it");
    expect(custom.notOver({ name: "Card" })).toBe("Nope");
    expect(custom.pickedUp({ name: "Card" })).toBe("Picked up Card.");
    expect(dragInstructions()).toEqual({ draggable: DEFAULT_DRAG_MESSAGES.instructions });
    expect(dragInstructions({ instructions: "Move it" })).toEqual({ draggable: "Move it" });
  });
});

describe("createDragAnnouncements", () => {
  const source = (
    names: Record<string, string>,
    places: Record<string, { place: string; position?: number; count?: number }>,
    options: {
      withPlace?: boolean;
      refusal?: (
        activeId: string | number,
        overId: string | number,
      ) => { place: string; reason: string } | null;
    } = {},
  ): DragAnnouncementSource => {
    const withPlace = options.withPlace ?? true;
    return {
      name: (id) => names[String(id)] ?? "",
      ...(withPlace
        ? {
            place: (_id, overId) =>
              overId === null ? (places.home ?? null) : (places[String(overId)] ?? null),
          }
        : {}),
      ...(options.refusal ? { refusal: options.refusal } : {}),
    };
  };

  it("announces pickup with and without a home place, and ignores unknown items", () => {
    const announcements = createDragAnnouncements(
      source({ 1: "Card", 2: "Note" }, { home: { place: "Inbox", position: 1, count: 2 } }),
    );
    expect(announcements.onDragStart({ activeId: 1 })).toBe(
      "Picked up Card. Over Inbox, position 1 of 2.",
    );
    expect(announcements.onDragStart({ activeId: 99 })).toBeUndefined();

    const withoutPlace = createDragAnnouncements(source({ 1: "Card" }, {}, { withPlace: false }));
    expect(withoutPlace.onDragStart({ activeId: 1 })).toBe("Picked up Card.");
  });

  it("announces over, deduplicates the same place, refuses and clears on leaving", () => {
    const refusal = { place: "Archive", reason: "Read only" };
    const announcements = createDragAnnouncements(
      source(
        { 1: "Card" },
        {
          home: { place: "Inbox", position: 1, count: 3 },
          board: { place: "Board", position: 1, count: 3 },
        },
        { refusal: (_active, over) => (String(over) === "2" ? refusal : null) },
      ),
    );
    announcements.onDragStart({ activeId: 1 });
    expect(announcements.onDragOver({ activeId: 1, overId: "board" })).toBe(
      "Over Board, position 1 of 3.",
    );
    expect(announcements.onDragOver({ activeId: 1, overId: "board" })).toBeUndefined();
    expect(announcements.onDragOver({ activeId: 1, overId: 2 })).toBe(
      "Card can't go to Archive. Read only",
    );
    expect(announcements.onDragOver({ activeId: 1, overId: null })).toBe(
      "Not over a place. Dropping now cancels.",
    );

    const noPlace = createDragAnnouncements(source({ 1: "Card" }, {}, { withPlace: false }));
    expect(noPlace.onDragOver({ activeId: 1, overId: 5 })).toBeUndefined();
    expect(noPlace.onDragOver({ activeId: 1, overId: null })).toBe(
      "Not over a place. Dropping now cancels.",
    );

    const missingPlace = createDragAnnouncements(source({ 1: "Card" }, {}));
    expect(missingPlace.onDragOver({ activeId: 1, overId: 5 })).toBe(
      "Not over a place. Dropping now cancels.",
    );
    expect(noPlace.onDragOver({ activeId: 99, overId: null })).toBeUndefined();
  });

  it("announces drop, refusal, cancel and missing placements", () => {
    const announcements = createDragAnnouncements(
      source(
        { 1: "Card" },
        {
          home: { place: "Inbox", position: 1, count: 3 },
          1: { place: "Board", position: 2, count: 4 },
        },
        {
          refusal: (_active, over) =>
            String(over) === "2" ? { place: "Archive", reason: "Read only" } : null,
        },
      ),
    );
    expect(announcements.onDragEnd({ activeId: 1, overId: 1 })).toBe(
      "Dropped Card in Board, position 2 of 4.",
    );
    expect(announcements.onDragEnd({ activeId: 1, overId: 2 })).toBe(
      "Read only. Cancelled. Card is back in Inbox, position 1 of 3.",
    );
    expect(announcements.onDragEnd({ activeId: 1, overId: null })).toBe(
      "Cancelled. Card is back in Inbox, position 1 of 3.",
    );
    expect(announcements.onDragEnd({ activeId: 99, overId: null })).toBeUndefined();

    const noPlace = createDragAnnouncements(source({ 1: "Card" }, {}, { withPlace: false }));
    expect(noPlace.onDragEnd({ activeId: 1, overId: 5 })).toBeUndefined();
    expect(noPlace.onDragEnd({ activeId: 1, overId: null })).toBe("Cancelled. Card is back.");

    const missing = createDragAnnouncements(source({ 1: "Card" }, {}));
    expect(missing.onDragEnd({ activeId: 1, overId: 5 })).toBe("Cancelled. Card is back.");

    const refusedNoHome = createDragAnnouncements(
      source({ 1: "Card" }, {}, { refusal: () => ({ place: "Archive", reason: "Read only" }) }),
    );
    expect(refusedNoHome.onDragEnd({ activeId: 1, overId: 2 })).toBe(
      "Read only. Cancelled. Card is back.",
    );
  });

  it("announces cancellation and stays silent when asked", () => {
    const announcements = createDragAnnouncements(
      source({ 1: "Card" }, { home: { place: "Inbox", position: 1, count: 2 } }),
    );
    expect(announcements.onDragCancel({ activeId: 1 })).toBe(
      "Cancelled. Card is back in Inbox, position 1 of 2.",
    );
    expect(announcements.onDragCancel({ activeId: 99 })).toBeUndefined();

    expect(SILENT_DRAG_ANNOUNCEMENTS.onDragStart({ activeId: 1 })).toBeUndefined();
    expect(SILENT_DRAG_ANNOUNCEMENTS.onDragOver({ activeId: 1, overId: 2 })).toBeUndefined();
    expect(SILENT_DRAG_ANNOUNCEMENTS.onDragEnd({ activeId: 1, overId: 2 })).toBeUndefined();
    expect(SILENT_DRAG_ANNOUNCEMENTS.onDragCancel({ activeId: 1 })).toBeUndefined();
  });
});
