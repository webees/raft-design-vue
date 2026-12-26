import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import PaneGrid from "./PaneGrid.vue";
import type { PaneGridCell } from "./pane-grid";

const mounted: VueWrapper[] = [];
const cells: PaneGridCell[] = [
  { id: "conversation", size: 360, min: 160, content: "Conversation" },
  { id: "notes", size: 320, min: 160, content: "Notes" },
  { id: "tasks", size: 280, min: 160, content: "Tasks" },
];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("PaneGrid keyboard resizing in a browser", () => {
  it("reports the real splitter keyboard layout through the capture-phase gate", async () => {
    const host = document.createElement("div");
    host.style.cssText = "width:900px;height:400px;";
    document.body.append(host);
    const onResize = vi.fn();
    mounted.push(
      mount(PaneGrid, {
        attachTo: host,
        props: { layoutKey: "browser", cells, onResize },
      }),
    );

    const handle = await vi.waitFor(() => {
      const element = host.querySelector<HTMLElement>('[data-slot="resizable-handle"]');
      expect(element).not.toBeNull();
      expect(element!.getBoundingClientRect().height).toBeGreaterThan(0);
      return element!;
    });
    const before = host
      .querySelector<HTMLElement>('[data-slot="pane-grid-cell"][id="conversation"]')!
      .getBoundingClientRect().width;

    handle.focus();
    expect(document.activeElement).toBe(handle);
    handle.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }),
    );

    await vi.waitFor(() => expect(onResize).toHaveBeenCalled());
    expect(onResize.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({
        conversation: expect.any(Number),
        notes: expect.any(Number),
        tasks: expect.any(Number),
      }),
    );
    expect(
      host
        .querySelector<HTMLElement>('[data-slot="pane-grid-cell"][id="conversation"]')!
        .getBoundingClientRect().width,
    ).toBeLessThan(before);
  });
});
