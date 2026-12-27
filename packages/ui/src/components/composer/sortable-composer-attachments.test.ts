import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import { defineComponent, h, nextTick, provide, reactive, ref } from "vue";
import type { DragSession } from "../../lib/drag-engine";
import DragScope from "../drag/DragScope.vue";
import SortableComposerAttachment from "./SortableComposerAttachment.vue";
import SortableComposerAttachments from "./SortableComposerAttachments.vue";
import { composerSortableContextKey } from "./composer-sortable-context";

const items = ["a", "b", "c"];

function mountList() {
  return mount(SortableComposerAttachments, {
    props: { items },
    slots: { default: ({ id }: { id: string }) => id },
    attachTo: document.body,
  });
}

describe("SortableComposerAttachments", () => {
  it("renders one row per attachment and exposes the slot id", () => {
    const wrapper = mountList();
    const rows = wrapper.findAll("[data-slot=sortable-composer-attachment]");
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.text())).toEqual(items);
    wrapper.unmount();

    const labelled = mount(SortableComposerAttachments, {
      props: { items },
      attrs: { class: "custom-list", "data-slot": "custom-list" },
      slots: { default: ({ id }: { id: string }) => id },
    });
    const list = labelled.find('[data-slot="custom-list"]');
    expect(list.exists()).toBe(true);
    expect(list.classes()).toContain("custom-list");
    labelled.unmount();
  });

  it("removes the previous label key when an attachment id changes", async () => {
    const labels = reactive(new Map<string, string>());
    const Host = defineComponent({
      props: { id: { type: String, required: true } },
      setup() {
        provide(composerSortableContextKey, {
          activeId: ref<string | null>(null),
          home: ref(true),
          labels,
        });
      },
      template: `<SortableComposerAttachment :id="id" label="Attachment">A</SortableComposerAttachment>`,
      components: { SortableComposerAttachment },
    });
    const wrapper = mount(Host, { props: { id: "a" }, attachTo: document.body });

    expect(labels.get("a")).toBe("Attachment");
    await wrapper.setProps({ id: "b" });
    expect(labels.has("a")).toBe(false);
    expect(labels.get("b")).toBe("Attachment");
    wrapper.unmount();
  });

  it("reorders with the keyboard and emits the new order", async () => {
    const wrapper = mountList();
    const first = wrapper.findAll("[data-slot=sortable-composer-attachment]")[0]!;

    await first.trigger("keydown", { code: "Space" });
    await first.trigger("keydown", { code: "ArrowRight" });
    await first.trigger("keydown", { code: "Space" });

    expect(wrapper.emitted("reorder")).toEqual([[["b", "a", "c"]]]);
    wrapper.unmount();
  });

  it("Escape cancels without emitting", async () => {
    const wrapper = mountList();
    const first = wrapper.findAll("[data-slot=sortable-composer-attachment]")[0]!;

    await first.trigger("keydown", { code: "Space" });
    await first.trigger("keydown", { code: "ArrowRight" });
    await first.trigger("keydown", { code: "Escape" });

    expect(wrapper.emitted("reorder")).toBeUndefined();
    wrapper.unmount();
  });

  it("handles pointer reorder guards, end and cancellation without duplicate emissions", async () => {
    const wrapper = mount(SortableComposerAttachments, {
      props: { items, horizontal: true },
      slots: { default: ({ id }: { id: string }) => h("button", id) },
      attachTo: document.body,
    });
    const lifecycle = wrapper.findComponent(DragScope).props() as unknown as {
      onDragStart: (session: DragSession) => void;
      onDragOver: (session: DragSession) => void;
      onDragEnd: (session: DragSession) => void;
      onDragCancel: (session: DragSession) => void;
    };
    const session = (
      id: string,
      over: string | undefined,
      keyboard: boolean,
      pointer = { x: 0, y: 0 },
    ) =>
      ({
        id,
        keyboard,
        pointer,
        over: over === undefined ? null : { id: over },
      }) as unknown as DragSession;

    lifecycle.onDragStart(session("b", undefined, false));
    await nextTick();
    lifecycle.onDragOver(session("b", "b", false, { x: 1, y: 0 }));
    lifecycle.onDragOver(session("b", undefined, false, { x: 1, y: 0 }));
    lifecycle.onDragOver(session("b", "missing", false, { x: 1, y: 0 }));
    lifecycle.onDragOver(session("b", "c", false, { x: 1, y: 0 }));
    await nextTick();
    expect(
      wrapper.findAll("[data-slot=sortable-composer-attachment]").map((row) => row.text()),
    ).toEqual(["a", "c", "b"]);
    lifecycle.onDragOver(session("b", "a", false, { x: 1, y: 0 }));
    await nextTick();
    expect(
      wrapper.findAll("[data-slot=sortable-composer-attachment]").map((row) => row.text()),
    ).toEqual(["a", "c", "b"]);
    lifecycle.onDragOver(session("b", "a", false, { x: 2, y: 0 }));
    await nextTick();
    expect(
      wrapper.findAll("[data-slot=sortable-composer-attachment]").map((row) => row.text()),
    ).toEqual(["b", "a", "c"]);
    expect(wrapper.emitted("reorder")).toBeUndefined();

    lifecycle.onDragEnd(session("b", "a", false, { x: 2, y: 0 }));
    expect(wrapper.emitted("reorder")?.at(-1)).toEqual([["b", "a", "c"]]);
    lifecycle.onDragOver(session("missing", "a", true));
    lifecycle.onDragEnd(session("b", undefined, true));
    expect(wrapper.emitted("reorder")?.at(-1)).toEqual([["a", "b", "c"]]);

    lifecycle.onDragCancel(session("missing", undefined, true));
    await nextTick();
    expect(wrapper.find('[data-dragging="true"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("preserves focus through cancellation and falls back when the focused control was removed", async () => {
    const wrapper = mount(SortableComposerAttachments, {
      props: { items },
      slots: {
        default: ({ id }: { id: string }) =>
          id === "a"
            ? h("span", [
                h("button", { class: "focus-a" }, "A"),
                h("button", { class: "focus-alt" }, "Alt"),
              ])
            : h("button", { class: `focus-${id}` }, id),
      },
      attachTo: document.body,
    });
    const lifecycle = wrapper.findComponent(DragScope).props() as unknown as {
      onDragStart: (session: DragSession) => void;
      onDragCancel: (session: DragSession) => void;
    };
    const first = wrapper.get(".focus-a");
    (first.element as HTMLElement).focus();
    lifecycle.onDragStart({
      id: "a",
      keyboard: true,
      over: null,
      pointer: { x: 0, y: 0 },
    } as unknown as DragSession);
    lifecycle.onDragCancel({
      id: "a",
      keyboard: true,
      over: null,
      pointer: { x: 0, y: 0 },
    } as unknown as DragSession);
    await nextTick();
    expect(document.activeElement).toBe(first.element);

    lifecycle.onDragStart({
      id: "a",
      keyboard: true,
      over: null,
      pointer: { x: 0, y: 0 },
    } as unknown as DragSession);
    first.element.remove();
    lifecycle.onDragCancel({
      id: "a",
      keyboard: true,
      over: null,
      pointer: { x: 0, y: 0 },
    } as unknown as DragSession);
    await nextTick();
    expect(
      document.activeElement?.closest('[data-slot="sortable-composer-attachment"]'),
    ).not.toBeNull();
    wrapper.unmount();
  });

  it("handles keyboard bridge keys after a real drag starts and ignores idle keys", async () => {
    const wrapper = mountList();
    const idle = new KeyboardEvent("keydown", {
      code: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(idle);
    expect(idle.defaultPrevented).toBe(false);

    const first = wrapper.get("[data-slot=sortable-composer-attachment]");
    (first.element as HTMLElement).focus();
    await first.trigger("keydown", { code: "Space" });
    const down = new KeyboardEvent("keydown", {
      code: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    const prevented = new KeyboardEvent("keydown", {
      code: "ArrowLeft",
      bubbles: true,
      cancelable: true,
    });
    prevented.preventDefault();
    window.dispatchEvent(prevented);
    const irrelevant = new KeyboardEvent("keydown", {
      code: "KeyA",
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(irrelevant);
    expect(irrelevant.defaultPrevented).toBe(false);
    const drop = new KeyboardEvent("keydown", {
      code: "Space",
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
    expect(wrapper.emitted("reorder")).toBeDefined();
    wrapper.unmount();
  });
});
