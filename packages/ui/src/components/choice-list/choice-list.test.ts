import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { helperText } from "../../lib/helper-text";

import ChoiceList from "./ChoiceList.vue";

const items = [
  {
    value: "a",
    label: "Alpha",
    description: helperText("First", { why: "audience", about: "alpha" }),
  },
  { value: "b", label: "Beta", action: "Edit" },
];

describe("ChoiceList", () => {
  it("renders rows, search and actions", () => {
    const wrapper = mount(ChoiceList, {
      props: { items, ariaLabel: "Options", search: "always" },
    });
    expect(wrapper.findAll("[data-slot=choice-list-item]")).toHaveLength(2);
    expect(wrapper.find("input[type=search]").exists()).toBe(true);
    expect(wrapper.text()).toContain("Edit");
  });

  it("selects a single value", async () => {
    const wrapper = mount(ChoiceList, {
      props: { items, ariaLabel: "Options", search: "always" },
    });
    await wrapper.findAll("[data-slot=radio-group-item]")[0]!.trigger("click");
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["a"]);
  });

  it("selects multiple values", async () => {
    const wrapper = mount(ChoiceList, {
      props: {
        items,
        ariaLabel: "Options",
        multiple: true,
        search: "always",
        defaultValue: ["a"],
      },
    });
    await wrapper.findAll("[data-slot=checkbox]")[1]!.trigger("click");
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([["a", "b"]]);
  });

  it("filters by search text", async () => {
    const wrapper = mount(ChoiceList, {
      props: { items, ariaLabel: "Options", search: "always" },
    });
    await wrapper.find("input[type=search]").setValue("beta");
    expect(wrapper.findAll("[data-slot=choice-list-item]")).toHaveLength(1);
  });

  it("hides auto search below six items", () => {
    const wrapper = mount(ChoiceList, { props: { items, ariaLabel: "Options" } });
    expect(wrapper.find("input[type=search]").exists()).toBe(false);
  });

  it("keeps pinned rows above the rest while searching", async () => {
    const wrapper = mount(ChoiceList, {
      props: {
        items: [
          { value: "a", label: "One" },
          { value: "b", label: "Two" },
        ],
        ariaLabel: "Options",
        defaultValue: "b",
        search: "always",
      },
    });
    await wrapper.find("input[type=search]").setValue("one");
    const rows = wrapper.findAll("[data-slot=choice-list-item]");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.text()).toContain("Two");
  });

  it("calls prop callbacks once when value and search change", async () => {
    const onValueChange = vi.fn();
    const onSearchValueChange = vi.fn();
    const wrapper = mount(ChoiceList, {
      props: {
        items,
        ariaLabel: "Options",
        search: "always",
        onValueChange,
        onSearchValueChange,
      },
    });

    await wrapper.find("input[type=search]").setValue("beta");
    await wrapper.findAll("[data-slot=radio-group-item]")[0]!.trigger("click");

    expect(onSearchValueChange).toHaveBeenCalledTimes(1);
    expect(onSearchValueChange).toHaveBeenCalledWith("beta");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("b");
  });

  it("uses a named group for multiple selection", () => {
    const wrapper = mount(ChoiceList, {
      props: { items, multiple: true, ariaLabel: "Members" },
    });
    expect(wrapper.find('[role="group"][aria-label="Members"]').exists()).toBe(true);
  });

  it("disables search and avoids native autocomplete when requested", () => {
    const wrapper = mount(ChoiceList, {
      props: {
        items,
        ariaLabel: "Options",
        search: "always",
        searchValue: "alpha",
        disabled: true,
      },
    });
    const input = wrapper.find("input[type=search]").element as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expect(input.autocomplete).toBe("off");
    expect(wrapper.find("button").classes()).toContain("size-control-small");
  });

  it("only renders the no-match status when search is available", () => {
    const wrapper = mount(ChoiceList, { props: { items, ariaLabel: "Options" } });
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
  });

  it("renders a direct grouped meta node without a fact wrapper", () => {
    const wrapper = mount(ChoiceList, {
      props: {
        items: [
          {
            value: "a",
            label: "Alpha",
            meta: { groups: [h("span", "direct"), ["first", "second"]] },
          },
        ],
        ariaLabel: "Options",
      },
    });
    const groups = wrapper.findAll("[data-slot=choice-list-meta-group]");
    expect(groups[0]?.find("[data-slot=choice-list-meta-fact]").exists()).toBe(false);
    expect(groups[0]?.text()).toContain("direct");
    expect(groups[1]?.findAll("[data-slot=choice-list-meta-fact]").length).toBe(2);
  });

  it("does not draw empty helper text or warn for a valid labelled list", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = mount(ChoiceList, {
      props: {
        items: [
          {
            value: "a",
            label: "Alpha",
            description: helperText("", { why: "consequence", about: "alpha" }),
          },
        ],
        ariaLabel: "Target",
        searchLabel: "Search",
        clearSearchLabel: "Clear",
      },
    });
    expect(wrapper.find("[data-slot=choice-list-description]").exists()).toBe(false);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("clears an orphaned controlled search even on initial mount", async () => {
    const onSearchValueChange = vi.fn();
    mount(ChoiceList, {
      props: {
        items,
        ariaLabel: "Options",
        search: "auto",
        searchValue: "stale",
        onSearchValueChange,
      },
    });
    await nextTick();
    expect(onSearchValueChange).toHaveBeenCalledTimes(1);
    expect(onSearchValueChange).toHaveBeenCalledWith("");
  });

  it("does not steal focus from a field and remembers that it already tried", async () => {
    const media = vi.fn(() => ({ matches: true }));
    vi.stubGlobal("matchMedia", media);
    const focus = vi.spyOn(HTMLInputElement.prototype, "focus");
    const select = document.createElement("select");
    document.body.append(select);
    select.focus();
    const wrapper = mount(ChoiceList, {
      props: { items, ariaLabel: "Options", search: "always" },
    });
    await nextTick();
    expect(focus).not.toHaveBeenCalled();

    (document.activeElement as HTMLElement | null)?.blur();
    select.remove();
    await wrapper.setProps({ items: [] });
    await nextTick();
    await wrapper.setProps({ items });
    await nextTick();
    expect(focus).not.toHaveBeenCalled();

    focus.mockRestore();
    vi.unstubAllGlobals();
  });

  it("focuses always-on search once when another field does not own focus", async () => {
    const media = vi.fn(() => ({ matches: true }));
    vi.stubGlobal("matchMedia", media);
    (document.activeElement as HTMLElement | null)?.blur();
    const focus = vi.spyOn(HTMLInputElement.prototype, "focus");
    const wrapper = mount(ChoiceList, {
      props: { items, ariaLabel: "Options", search: "always" },
    });
    await nextTick();
    expect(focus).toHaveBeenCalledTimes(1);

    await wrapper.setProps({ items: [] });
    await nextTick();
    await wrapper.setProps({ items });
    await nextTick();
    expect(focus).toHaveBeenCalledTimes(1);

    focus.mockRestore();
    vi.unstubAllGlobals();
  });

  it("warns once-per-effect for items that lose description lines", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mount(ChoiceList, {
      props: {
        items: [
          {
            value: "a",
            label: "Alpha",
            description: [
              helperText("one", { why: "audience", about: "alpha" }),
              helperText("two", { why: "audience", about: "alpha" }),
              helperText("three", { why: "audience", about: "alpha" }),
            ],
          },
        ],
        ariaLabel: "Options",
      },
    });
    expect(warn).toHaveBeenCalledWith(
      "raft-ui: a ChoiceList item has more than 2 description lines; only the first 2 are drawn.",
    );
    warn.mockRestore();
  });

  it("keeps unknown groups in row order without fake section semantics", () => {
    const wrapper = mount(ChoiceList, {
      props: {
        items: [
          { value: "a", label: "First", group: "x" },
          { value: "b", label: "Second", group: "y" },
          { value: "c", label: "Third", group: "x" },
        ],
        ariaLabel: "Options",
      },
    });
    expect(wrapper.findAll("[data-slot=choice-list-section]")).toHaveLength(0);
    expect(wrapper.findAll("[data-slot=choice-list-item]").map((item) => item.text())).toEqual([
      "First",
      "Second",
      "Third",
    ]);
  });

  it("forwards root attrs and caller classes exactly once", () => {
    const wrapper = mount(ChoiceList, {
      props: { items, ariaLabel: "Options", className: "caller-prop" },
      attrs: { class: "caller-attr", "data-testid": "choices" },
    });
    const root = wrapper.get("[data-slot=choice-list]");
    expect(wrapper.props("className")).toBe("caller-prop");
    expect(root.attributes("data-testid")).toBe("choices");
    expect(root.classes()).toContain("caller-prop");
    expect(root.classes()).toContain("caller-attr");
    expect(root.element.className.match(/caller-attr/g)).toHaveLength(1);
  });
});
