import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import { defineComponent, provide, reactive, ref } from "vue";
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
});
