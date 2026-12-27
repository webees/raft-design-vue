import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, test, vi } from "vitest";
import { nextTick } from "vue";

import ResizableGroup from "../resizable/ResizableGroup.vue";
import PaneGrid from "./PaneGrid.vue";
import type { PaneGridCell } from "./pane-grid";

afterEach(() => {
  document.body.innerHTML = "";
});

const CELLS: PaneGridCell[] = [
  { id: "conversation", size: 360, min: 160, content: "Conversation", keepWhenMaximized: true },
  { id: "notes", size: 320, min: 160, content: "Notes", data: { "data-pane-id": "notes" } },
  { id: "tasks", size: 280, min: 160, content: "Tasks" },
];

const cell = (text: string) =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=pane-grid-cell]")].find((el) =>
    el.textContent?.includes(text),
  );

describe("PaneGrid maximized", () => {
  test("fills the grid with one cell and keeps the others mounted, hidden", async () => {
    mount(PaneGrid, {
      attachTo: document.body,
      props: { layoutKey: "three", cells: CELLS, maximized: "notes" },
    });
    await nextTick();
    const grid = document.querySelector<HTMLElement>("[data-slot=pane-grid]");
    expect(grid?.dataset.maximized).toBe("notes");
    expect(cell("Notes")?.classList.contains("flex-1")).toBe(true);
    expect(cell("Tasks")?.classList.contains("hidden")).toBe(true);
    expect(cell("Notes")?.dataset.paneId).toBe("notes");
  });

  test("keeps a cell marked `keepWhenMaximized` on screen at its saved size", async () => {
    mount(PaneGrid, {
      attachTo: document.body,
      props: { layoutKey: "three", cells: CELLS, maximized: "notes" },
    });
    await nextTick();
    expect(cell("Conversation")?.classList.contains("hidden")).toBe(false);
    expect(cell("Conversation")?.style.width).toBe("360px");
  });

  test("stacks the cells of a vertical grid", async () => {
    mount(PaneGrid, {
      attachTo: document.body,
      props: { layoutKey: "two", orientation: "vertical", cells: CELLS, maximized: "tasks" },
    });
    await nextTick();
    const grid = document.querySelector<HTMLElement>("[data-slot=pane-grid]");
    expect(grid?.classList.contains("flex-col")).toBe(true);
    expect(cell("Conversation")?.style.height).toBe("360px");
  });
});

describe("PaneGrid", () => {
  test("renders one panel per cell with px sizes and a handle between them", async () => {
    mount(PaneGrid, { attachTo: document.body, props: { layoutKey: "three", cells: CELLS } });
    await nextTick();
    expect(document.querySelectorAll('[data-slot="pane-grid-cell"]')).toHaveLength(3);
    const handles = [...document.querySelectorAll<HTMLElement>('[data-slot="resizable-handle"]')];
    expect(handles).toHaveLength(2);
    expect(handles[0]?.getAttribute("aria-label")).toBe("Resize");
  });

  test("a fixed cell's handles are disabled", async () => {
    mount(PaneGrid, {
      attachTo: document.body,
      props: {
        layoutKey: "fixed",
        cells: [
          { id: "a", size: 200, min: 160, content: "A" },
          { id: "b", size: 40, fixed: true, content: "B" },
          { id: "c", size: 200, min: 160, content: "C" },
        ],
      },
    });
    await nextTick();
    const handles = [...document.querySelectorAll<HTMLElement>('[data-slot="resizable-handle"]')];
    expect(handles).toHaveLength(2);
    expect(
      handles.every(
        (handle) =>
          handle.getAttribute("aria-disabled") === "true" || handle.hasAttribute("data-disabled"),
      ),
    ).toBe(true);
  });

  test("reports a keyboard resize, then stops tracking it", async () => {
    const onResize = vi.fn();
    const wrapper = mount(PaneGrid, {
      attachTo: document.body,
      props: { layoutKey: "three", cells: CELLS, onResize },
    });
    await nextTick();
    const grid = document.querySelector<HTMLElement>("[data-slot=pane-grid]")!;
    Object.defineProperty(grid, "offsetWidth", { configurable: true, value: 800 });
    const group = wrapper.findComponent(ResizableGroup);
    const handle = document.querySelector<HTMLElement>('[data-slot="resizable-handle"]')!;
    const target = document.createElement("span");
    handle.append(target);
    target.addEventListener("keydown", (event) => {
      group.vm.$emit("layout", [360, 320, 280]);
      event.stopPropagation();
    });
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }),
    );
    expect(onResize).toHaveBeenCalledTimes(1);
    expect(onResize).toHaveBeenCalledWith({ conversation: 360, notes: 320, tasks: 280 });

    await Promise.resolve();
    group.vm.$emit("layout", [300, 340, 320]);
    expect(onResize).toHaveBeenCalledTimes(1);
  });

  test("stops tracking a pointer resize after pointercancel", async () => {
    const onResize = vi.fn();
    const wrapper = mount(PaneGrid, {
      attachTo: document.body,
      props: { layoutKey: "three", cells: CELLS, onResize },
    });
    await nextTick();
    const grid = document.querySelector<HTMLElement>("[data-slot=pane-grid]")!;
    Object.defineProperty(grid, "offsetWidth", { configurable: true, value: 800 });
    const group = wrapper.findComponent(ResizableGroup);
    const handle = document.querySelector<HTMLElement>('[data-slot="resizable-handle"]')!;
    handle.dispatchEvent(
      Object.assign(new Event("pointerdown", { bubbles: true }), { pointerId: 7 }),
    );
    group.vm.$emit("layout", [360, 320, 280]);
    expect(onResize).toHaveBeenCalledTimes(1);

    window.dispatchEvent(Object.assign(new Event("pointercancel"), { pointerId: 7 }));
    group.vm.$emit("layout", [300, 340, 320]);
    expect(onResize).toHaveBeenCalledTimes(1);
  });

  test("uses the resizable group as the single root and merges caller classes once", async () => {
    mount(PaneGrid, {
      attachTo: document.body,
      props: {
        layoutKey: "three",
        cells: CELLS,
        className: "custom-grid",
        maximized: "missing",
      },
      attrs: { class: "caller-grid", "data-testid": "grid" },
    });
    await nextTick();
    const grids = document.querySelectorAll<HTMLElement>('[data-slot="pane-grid"]');
    expect(grids).toHaveLength(1);
    const grid = grids[0]!;
    expect(grid.hasAttribute("data-panel-group")).toBe(true);
    expect(document.querySelector('[data-slot="resizable-group"]')).toBeNull();
    expect(grid.dataset.testid).toBe("grid");
    expect(grid.classList.contains("custom-grid")).toBe(true);
    expect(grid.classList.contains("caller-grid")).toBe(true);
    expect(grid.getAttribute("data-maximized")).toBeNull();
  });

  test("removes pointer listeners on unmount", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const wrapper = mount(PaneGrid, {
      attachTo: document.body,
      props: { layoutKey: "three", cells: CELLS, onResize: vi.fn() },
    });
    await nextTick();
    const handle = document.querySelector<HTMLElement>('[data-slot="resizable-handle"]')!;
    handle.dispatchEvent(
      Object.assign(new Event("pointerdown", { bubbles: true }), { pointerId: 9 }),
    );
    const up = add.mock.calls.find(([type]) => type === "pointerup")?.[1];
    expect(typeof up).toBe("function");
    wrapper.unmount();
    expect(remove).toHaveBeenCalledWith("pointerup", up);
    expect(remove).toHaveBeenCalledWith("pointercancel", expect.any(Function));
    add.mockRestore();
    remove.mockRestore();
  });
});
