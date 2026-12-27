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
  it("keeps a fixed pane at its pixel size when the grid shrinks", async () => {
    const host = document.createElement("div");
    host.style.cssText = "width:1200px;height:320px;";
    document.body.append(host);
    mounted.push(
      mount(PaneGrid, {
        attachTo: host,
        props: {
          layoutKey: "fixed",
          cells: [
            { id: "conversation", size: 200, min: 120, content: "Conversation" },
            { id: "toolbar", size: 40, fixed: true, content: "Toolbar" },
            { id: "notes", size: 200, min: 120, content: "Notes" },
          ],
        },
      }),
    );

    const fixed = await vi.waitFor(() => {
      const element = host.querySelector<HTMLElement>('[data-slot="pane-grid-cell"][id="toolbar"]');
      expect(element?.getBoundingClientRect().width).toBeGreaterThan(0);
      return element!;
    });
    expect(Math.abs(fixed.getBoundingClientRect().width - 40)).toBeLessThanOrEqual(1);

    host.style.width = "600px";
    await vi.waitFor(() => {
      expect(Math.abs(fixed.getBoundingClientRect().width - 40)).toBeLessThanOrEqual(1);
    });
  });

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

  it("reports pointer dragging that starts inside a handle hit margin", async () => {
    const onResize = vi.fn();
    const host = document.createElement("div");
    host.style.cssText = "width:360px;height:320px;";
    document.body.append(host);
    mounted.push(
      mount(PaneGrid, {
        attachTo: host,
        props: {
          layoutKey: "hit-margin",
          cells: [
            { id: "conversation", size: 160, min: 80, content: "Conversation" },
            { id: "notes", size: 120, min: 80, content: "Notes" },
            { id: "tasks", size: 80, min: 40, content: "Tasks" },
          ],
          onResize,
        },
      }),
    );

    const handle = await vi.waitFor(() => {
      const element = host.querySelector<HTMLElement>('[data-slot="resizable-handle"]');
      expect(element).not.toBeNull();
      expect(element!.getBoundingClientRect().width).toBeGreaterThan(0);
      return element!;
    });
    const rect = handle.getBoundingClientRect();
    const startX = rect.right + 2;
    const startY = rect.top + rect.height / 2;
    const target = document.elementFromPoint(startX, startY);
    expect(target).not.toBeNull();
    expect(handle.contains(target)).toBe(false);

    target!.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        button: 0,
        buttons: 1,
        clientX: startX,
        clientY: startY,
        pointerId: 1,
        pointerType: "mouse",
      }),
    );
    target!.dispatchEvent(
      new MouseEvent("mousedown", {
        bubbles: true,
        button: 0,
        buttons: 1,
        clientX: startX,
        clientY: startY,
      }),
    );
    await vi.waitFor(() =>
      expect(handle.getAttribute("data-resize-handle-active")).toBe("pointer"),
    );

    document.body.dispatchEvent(
      new MouseEvent("mousemove", {
        bubbles: true,
        buttons: 1,
        clientX: startX - 40,
        clientY: startY,
      }),
    );
    window.dispatchEvent(
      new MouseEvent("mouseup", {
        bubbles: true,
        button: 0,
        clientX: startX - 40,
        clientY: startY,
      }),
    );

    await vi.waitFor(() => expect(onResize).toHaveBeenCalled());
    expect(onResize.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({
        conversation: expect.any(Number),
        notes: expect.any(Number),
        tasks: expect.any(Number),
      }),
    );
  });
});
