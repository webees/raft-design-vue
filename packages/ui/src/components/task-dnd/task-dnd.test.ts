import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import TaskDndProvider from "./TaskDndProvider.vue";
import TaskDraggable from "./TaskDraggable.vue";
import TaskDragOverlay from "./TaskDragOverlay.vue";
import TaskDropPlaceholder from "./TaskDropPlaceholder.vue";
import TaskDropZone from "./TaskDropZone.vue";
import { useTaskDnd } from "./task-dnd-context";

const ContextCapture = defineComponent({
  setup(_, { expose }) {
    expose({ context: useTaskDnd() });
    return () => h("span", { "data-testid": "context-capture" });
  },
});

const components = {
  TaskDndProvider,
  TaskDraggable,
  TaskDragOverlay,
  ContextCapture,
  TaskDropPlaceholder,
  TaskDropZone,
};

function setRect(element: Element, top: number, left = 0, width = 100, height = 40) {
  Object.defineProperty(element, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      bottom: top + height,
      height,
      left,
      right: left + width,
      top,
      width,
      x: left,
      y: top,
    }),
  });
}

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

  it("tracks allowed, blocked and excluded drop states during keyboard moves", async () => {
    const onDragStart = vi.fn();
    const onDragMove = vi.fn();
    const onDragOver = vi.fn();
    const onMove = vi.fn();
    const onDragEnd = vi.fn();
    const onDragCancel = vi.fn();
    const isDropAllowed = vi.fn(
      (activeId, overId, overData) =>
        activeId === "card" && overId === "zone-a" && overData?.kind === "a",
    );
    const wrapper = mount(
      {
        components,
        setup() {
          const placeholderPlacement = ref<"before" | "after">("after");
          return {
            isDropAllowed,
            onDragCancel,
            onDragEnd,
            onDragMove,
            onDragOver,
            onDragStart,
            onMove,
            placeholderPlacement,
          };
        },
        template: `
        <div>
          <TaskDndProvider
            :is-drop-allowed="isDropAllowed"
            :on-drag-start="onDragStart"
            :on-drag-move="onDragMove"
            :on-drag-over="onDragOver"
            :on-drag-end="onDragEnd"
            :on-drag-cancel="onDragCancel"
            :on-move="onMove"
          >
            <TaskDraggable id="card" drop-id="card-drop" :drop-data="{ own: true }">
              <TaskDropPlaceholder
                id="card-drop"
                placement="before"
                data-testid="own-drop"
              />
              Card
            </TaskDraggable>
            <TaskDropZone id="zone-a" drag-into data-testid="zone-a" :data="{ kind: 'a' }">
              <TaskDropPlaceholder
                id="zone-a"
                :placement="placeholderPlacement"
                data-testid="zone-a-drop"
              />
            </TaskDropZone>
            <TaskDropZone id="zone-b" data-testid="zone-b" :data="{ kind: 'b' }" />
            <ContextCapture />
          </TaskDndProvider>
        </div>
      `,
      },
      { attachTo: document.body },
    );
    await nextTick();

    const card = wrapper.get("[data-slot=task-draggable]");
    const zoneA = wrapper.get("[data-testid=zone-a]");
    const zoneB = wrapper.get("[data-testid=zone-b]");
    setRect(card.element, 300, 0, 120, 52);
    setRect(zoneA.element, 10, 0, 120, 40);
    setRect(zoneB.element, 100, 0, 120, 40);
    const context = (
      wrapper.findComponent(ContextCapture).vm as unknown as {
        context: ReturnType<typeof useTaskDnd>;
      }
    ).context;
    expect(context?.engine.droppables.size).toBe(3);

    await card.trigger("keydown", { key: " " });
    await nextTick();
    expect(onDragStart).toHaveBeenCalledOnce();
    expect(zoneA.attributes("data-drop-state")).toBe("idle");

    await card.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(onDragMove).toHaveBeenCalled();
    expect(onDragOver).toHaveBeenCalled();
    expect(zoneA.attributes("data-drop-state")).toBe("allowed");
    expect(zoneA.attributes("data-drag-into")).toBe("");
    expect(wrapper.get("[data-testid=zone-a-drop]").attributes("data-drop-state")).toBe("idle");
    expect(wrapper.get("[data-testid=own-drop]").attributes("data-drop-state")).toBe("idle");

    (wrapper.vm as unknown as { placeholderPlacement: "before" }).placeholderPlacement = "before";
    await nextTick();
    expect(wrapper.get("[data-testid=zone-a-drop]").attributes("data-drop-state")).toBe("allowed");

    await card.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(zoneB.attributes("data-drop-state")).toBe("blocked");
    expect(isDropAllowed).toHaveBeenCalledWith("card", "zone-b", { kind: "b" });

    await card.trigger("keydown", { key: "Escape" });
    await nextTick();
    expect(onDragCancel).toHaveBeenCalledOnce();
    expect(onDragEnd).not.toHaveBeenCalled();
    expect(zoneA.attributes("data-drop-state")).toBe("idle");

    await card.trigger("keydown", { key: "Enter" });
    await nextTick();
    await card.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    await card.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(onMove).toHaveBeenCalledWith({
      activeId: "card",
      overData: { kind: "a" },
      overId: "zone-a",
      placement: "before",
    });
    expect(onDragEnd).toHaveBeenCalledWith(expect.objectContaining({ id: "card" }), "drop");
    expect(zoneA.attributes("data-drop-state")).toBe("idle");
    wrapper.unmount();
  });

  it("routes rejected move promises to onMoveError", async () => {
    const error = new Error("move failed");
    const onMove = vi.fn(async () => {
      throw error;
    });
    const onMoveError = vi.fn();
    const onDragEnd = vi.fn();
    const wrapper = mount(
      {
        components,
        setup() {
          return { onDragEnd, onMove, onMoveError };
        },
        template: `
        <div>
          <TaskDndProvider
            :is-drop-allowed="() => true"
            :on-drag-end="onDragEnd"
            :on-move="onMove"
            :on-move-error="onMoveError"
          >
            <TaskDraggable id="card">Card</TaskDraggable>
            <TaskDropZone id="zone" :data="{ id: 1 }" />
          </TaskDndProvider>
        </div>
      `,
      },
      { attachTo: document.body },
    );
    await nextTick();
    const card = wrapper.get("[data-slot=task-draggable]");
    setRect(card.element, 10, 0, 100, 30);
    setRect(wrapper.get("[data-slot=task-drop-zone]").element, 100, 0, 100, 30);

    await card.trigger("keydown", { key: " " });
    await card.trigger("keydown", { key: "ArrowDown" });
    await card.trigger("keydown", { key: " " });
    await flushPromises();

    const details = {
      activeId: "card",
      overData: { id: 1 },
      overId: "zone",
      placement: "before",
    };
    expect(onMove).toHaveBeenCalledWith(details);
    expect(onMoveError).toHaveBeenCalledWith(error, details);
    expect(onDragEnd).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it("forwards caller attributes and supports a standalone drop zone", async () => {
    const standalone = mount(TaskDropZone, {
      props: { id: "standalone" },
      slots: { default: ({ dropState }) => dropState },
    });
    expect(standalone.text()).toBe("idle");
    expect(standalone.attributes("data-drop-state")).toBe("idle");
    standalone.unmount();

    const wrapper = mount({
      components,
      template: `
        <TaskDndProvider>
          <TaskDropZone
            id="zone"
            as="section"
            class="custom-zone"
            data-slot="caller-zone"
            data-caller="yes"
            disabled
          >
            <template #default="{ dropState }">
              <span data-testid="slot-state">{{ dropState }}</span>
            </template>
          </TaskDropZone>
          <TaskDraggable
            id="card"
            class="custom-card"
            role="listitem"
            tabindex="-1"
            aria-disabled="false"
            aria-pressed="mixed"
            aria-roledescription="task card"
            aria-describedby="external-help"
            style="color: red"
            data-caller="card"
          >
            Card
          </TaskDraggable>
          <TaskDraggable id="disabled-card" disabled>Disabled</TaskDraggable>
        </TaskDndProvider>
      `,
    });
    await nextTick();

    const zone = wrapper.get("[data-testid=slot-state]").element.parentElement;
    expect(zone?.tagName).toBe("SECTION");
    expect(zone?.classList.contains("custom-zone")).toBe(true);
    expect(zone?.getAttribute("data-slot")).toBe("caller-zone");
    expect(zone?.getAttribute("data-caller")).toBe("yes");
    expect(wrapper.get("[data-testid=slot-state]").text()).toBe("idle");

    const card = wrapper.get("[data-slot=task-draggable][role=listitem]");
    const disabledCard = wrapper.get("[data-slot=task-draggable][data-disabled=true]");
    expect(card.attributes("role")).toBe("listitem");
    expect(card.attributes("tabindex")).toBe("-1");
    expect(card.attributes("aria-disabled")).toBe("false");
    expect(card.attributes("aria-pressed")).toBe("mixed");
    expect(card.attributes("aria-roledescription")).toBe("task card");
    expect(card.attributes("aria-describedby")).toBe("external-help");
    expect(card.attributes("data-caller")).toBe("card");
    expect((card.element as HTMLElement).style.color).toBe("red");

    expect(disabledCard.attributes("aria-disabled")).toBe("true");
    expect(disabledCard.attributes("data-disabled")).toBe("true");
    expect(disabledCard.attributes("data-long-press-owner")).toBeUndefined();
    wrapper.unmount();
  });

  it("merges component attrs and active height into its style", async () => {
    const wrapper = mount({
      components,
      template: `
        <TaskDndProvider>
          <TaskDraggable id="card">
            <TaskDropPlaceholder
              id="card-drop"
              data-slot="caller-drop"
              aria-hidden="false"
              style="opacity: 0.5"
            />
            Card
          </TaskDraggable>
        </TaskDndProvider>
      `,
    });
    await nextTick();
    const card = wrapper.get("[data-slot=task-draggable]");
    setRect(card.element, 0, 0, 100, 56);
    await card.trigger("keydown", { key: " " });
    await nextTick();

    const target = wrapper.get("[data-slot=caller-drop]");
    expect(target.attributes("aria-hidden")).toBe("false");
    expect((target.element as HTMLElement).style.opacity).toBe("0.5");
    expect((target.element as HTMLElement).style.cssText).toContain("56px");
    wrapper.unmount();
  });
});
