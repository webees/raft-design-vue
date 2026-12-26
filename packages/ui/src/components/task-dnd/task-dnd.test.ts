import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import TaskDndProvider from "./TaskDndProvider.vue";
import TaskDraggable from "./TaskDraggable.vue";
import TaskDragOverlay from "./TaskDragOverlay.vue";
import TaskDropPlaceholder from "./TaskDropPlaceholder.vue";
import TaskDropZone from "./TaskDropZone.vue";

const components = {
  TaskDndProvider,
  TaskDraggable,
  TaskDragOverlay,
  TaskDropPlaceholder,
  TaskDropZone,
};

describe("TaskDnd", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders a draggable card and its drop zones", async () => {
    const wrapper = mount({
      components,
      template: `
        <TaskDndProvider>
          <TaskDropZone id="doing">
            <TaskDropPlaceholder id="doing" placement="before" />
            <TaskDraggable id="card" drop-id="card-drop">
              Card
            </TaskDraggable>
          </TaskDropZone>
        </TaskDndProvider>
      `,
    });
    await nextTick();

    expect(wrapper.find('[data-slot="task-draggable"]').text()).toBe("Card");
    expect(wrapper.find('[data-slot="task-drop-zone"]').attributes("data-drop-state")).toBe("idle");
    expect(wrapper.find('[data-slot="task-drop-placeholder"]').exists()).toBe(true);
  });

  it("links instructions, renders the overlay and announces custom drag messages", async () => {
    const wrapper = mount({
      components,
      data: () => ({
        accessibility: {
          screenReaderInstructions: { draggable: "Custom drag instructions" },
          announcements: { onDragStart: () => "Lifted card" },
        },
      }),
      template: `
        <TaskDndProvider :accessibility="accessibility">
          <TaskDragOverlay>
            <div data-test="ghost">Ghost</div>
          </TaskDragOverlay>
          <TaskDraggable id="card">Card</TaskDraggable>
        </TaskDndProvider>
      `,
    });
    await nextTick();

    const card = wrapper.get("[data-slot=task-draggable]");
    const instructions = wrapper.get('[id^="raft-task-dnd-instructions-"]');
    expect(instructions.text()).toBe("Custom drag instructions");
    expect(card.attributes("aria-describedby")).toBe(instructions.attributes("id"));
    expect(card.attributes("aria-roledescription")).toBe("draggable");
    expect(card.attributes("data-long-press-owner")).toBe("");
    expect(card.attributes("aria-pressed")).toBeUndefined();
    expect(document.querySelector("[data-slot=task-drag-overlay]")).toBeNull();

    await card.trigger("keydown", { key: " " });
    await nextTick();
    await nextTick();

    expect(document.querySelector("[data-slot=task-drag-overlay]")?.textContent).toContain("Ghost");
    expect(wrapper.get("[data-slot=drag-live-region]").text()).toBe("Lifted card");
    expect(card.attributes("aria-pressed")).toBe("true");
    wrapper.unmount();
  });

  it("keeps caller inline styles over drag transforms", async () => {
    const wrapper = mount({
      components,
      template: `
        <TaskDndProvider>
          <TaskDraggable id="card" style="transform: rotate(2deg)">
            Card
          </TaskDraggable>
        </TaskDndProvider>
      `,
    });
    const card = wrapper.get("[data-slot=task-draggable]");
    await card.trigger("keydown", { key: " " });
    await nextTick();
    expect((card.element as HTMLElement).style.transform).toBe("rotate(2deg)");
    wrapper.unmount();
  });
});
