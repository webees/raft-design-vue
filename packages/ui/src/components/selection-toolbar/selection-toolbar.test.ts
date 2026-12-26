import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { Fragment, h, reactive, type VNodeChild } from "vue";

import FitToolbar from "../fit-toolbar/FitToolbar.vue";
import TooltipProvider from "../tooltip/TooltipProvider.vue";
import SelectionToolbarAction from "./SelectionToolbarAction.vue";
import SelectionToolbarHint from "./SelectionToolbarHint.vue";

const mountInToolbar = (node: () => VNodeChild) =>
  mount(TooltipProvider, {
    slots: {
      default: () => h(FitToolbar, {}, { default: () => h(Fragment, null, [node()]) }),
    },
  });

describe("SelectionToolbarAction", () => {
  it("keeps the label mounted so the button always has an accessible name", () => {
    const wrapper = mountInToolbar(() =>
      h(
        SelectionToolbarAction,
        { id: "copy" },
        {
          default: () => "Copy",
          icon: () => h("span", { "data-icon": "" }),
        },
      ),
    );

    const label = wrapper.find('[data-slot="selection-toolbar-action-label"]');
    expect(label.exists()).toBe(true);
    expect(label.text()).toBe("Copy");
  });

  it("warns once when a menu action has no moreItem", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mountInToolbar(() => [
      h(SelectionToolbarAction, { id: "format", menu: true }, { default: () => "Format" }),
      h(SelectionToolbarAction, { id: "more", menu: true }, { default: () => "More" }),
    ]);

    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("renders the icon next to the label", () => {
    const wrapper = mountInToolbar(() =>
      h(
        SelectionToolbarAction,
        { id: "copy" },
        {
          default: () => "Copy",
          icon: () => h("span", { "data-icon": "" }),
        },
      ),
    );

    expect(wrapper.find("[data-selection-toolbar-action] [data-icon]").exists()).toBe(true);
  });

  it("updates fit steps when order props change", async () => {
    const orders = reactive({ labelOrder: 30, moreOrder: 40 });
    const wrapper = mount(TooltipProvider, {
      slots: {
        default: () =>
          h(
            FitToolbar,
            {},
            {
              default: () =>
                h(
                  SelectionToolbarAction,
                  { id: "copy", labelOrder: orders.labelOrder, moreOrder: orders.moreOrder },
                  { default: () => "Copy" },
                ),
            },
          ),
      },
    });
    const action = wrapper.get("[data-selection-toolbar-action]");

    expect(action.attributes("data-fit-steps")).toContain("label:30");
    expect(action.attributes("data-fit-steps")).toContain("more:40");
    orders.labelOrder = 35;
    orders.moreOrder = 45;
    await wrapper.vm.$nextTick();
    expect(action.attributes("data-fit-steps")).toContain("label:35");
    expect(action.attributes("data-fit-steps")).toContain("more:45");
  });

  it("mounts the hint inside the fit toolbar with an overridable slot", () => {
    const wrapper = mountInToolbar(() =>
      h(SelectionToolbarHint, { "data-slot": "custom-hint" }, { default: () => "2 skipped" }),
    );
    const hint = wrapper.get("[data-slot=custom-hint]");

    expect(hint.attributes("data-fit-steps")).toBe("label:10");
    expect(hint.text()).toBe("2 skipped");
  });
});
