import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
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

  it("renders media, non-string labels, sections and footer content", () => {
    const wrapper = mount(ChoiceList, {
      props: {
        items: [
          {
            value: "media",
            label: 42,
            group: "media",
            media: h("span", { "data-slot": "custom-media" }, "M"),
            meta: { groups: [["size", "format"]] },
          },
          { value: "plain", label: "Plain", group: "plain" },
        ],
        groups: [
          { value: "media", label: h("strong", "Media files") },
          { value: "plain", label: "Plain files" },
        ],
        fill: true,
        footer: h("span", { "data-slot": "custom-footer" }, "Footer"),
        ariaLabel: "Files",
      },
    });

    expect(wrapper.find("[data-slot=choice-list-media]").text()).toBe("M");
    expect(wrapper.find("[data-slot=choice-list-label]").text()).toBe("42");
    expect(wrapper.find("[data-slot=choice-list-section] strong").text()).toBe("Media files");
    expect(wrapper.findAll("[data-slot=choice-list-meta-fact]")).toHaveLength(2);
    expect(wrapper.find("[data-slot=choice-list-footer]").text()).toContain("Footer");
  });

  it("supports custom empty content and a scoped footer slot", () => {
    const wrapper = mount(ChoiceList, {
      props: {
        items: [],
        empty: h("span", { "data-slot": "custom-empty" }, "Nothing selected"),
        ariaLabel: "Files",
      },
      slots: {
        footer: ({ className }: { className?: string }) =>
          h("span", { class: className, "data-slot": "slotted-footer" }, "Done"),
      },
    });

    expect(wrapper.find("[data-slot=choice-list-note]").text()).toBe("Nothing selected");
    expect(wrapper.find("[data-slot=slotted-footer]").text()).toBe("Done");
    expect(wrapper.find("[role=status]").exists()).toBe(false);
  });

  it("honours controlled values and disables every control when the list is disabled", async () => {
    const onValueChange = vi.fn();
    const wrapper = mount(ChoiceList, {
      props: {
        items: [
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta", disabled: true },
        ],
        multiple: true,
        value: ["a"],
        disabled: true,
        onValueChange,
        ariaLabel: "Options",
      },
    });

    expect(wrapper.get("[role=group]").attributes("aria-disabled")).toBe("true");
    expect(wrapper.findAll("[role=checkbox]").every((row) => row.attributes("aria-disabled"))).toBe(
      true,
    );
    await wrapper.get("[role=checkbox]").trigger("click");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("toggles multiple rows and preserves the order of the remaining selection", async () => {
    const onValueChange = vi.fn();
    const wrapper = mount(ChoiceList, {
      props: {
        items: [
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta" },
        ],
        multiple: true,
        defaultValue: ["a"],
        onValueChange,
        ariaLabel: "Options",
      },
    });

    const boxes = wrapper.findAll("[role=checkbox]");
    await boxes[1]!.trigger("click");
    expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"]);
    await boxes[0]!.trigger("click");
    expect(onValueChange).toHaveBeenLastCalledWith(["b"]);
  });

  it("clears an uncontrolled query when filtering stops being available", async () => {
    const onSearchValueChange = vi.fn();
    const wrapper = mount(ChoiceList, {
      props: {
        items: Array.from({ length: 6 }, (_, index) => ({
          value: String(index),
          label: `Row ${index}`,
        })),
        defaultSearchValue: "Row",
        onSearchValueChange,
        ariaLabel: "Options",
      },
    });

    expect(wrapper.find("input[type=search]").exists()).toBe(true);
    await wrapper.setProps({ items: [{ value: "0", label: "Only row" }] });
    expect(wrapper.find("input[type=search]").exists()).toBe(false);
    expect(onSearchValueChange).toHaveBeenLastCalledWith("");
  });

  it("uses matched values, keeps the selected row pinned and tolerates stale ids", async () => {
    const onSearchValueChange = vi.fn();
    const wrapper = mount(ChoiceList, {
      props: {
        items: [
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta" },
          { value: "c", label: "Gamma" },
        ],
        value: "a",
        search: "always",
        searchValue: "no match in the language",
        matchedValues: ["c", "missing"],
        clearSearchLabel: "Clear filter",
        onSearchValueChange,
        ariaLabel: "Options",
      },
    });

    expect(wrapper.findAll("[data-slot=choice-list-item]").map((row) => row.text())).toEqual([
      expect.stringContaining("Alpha"),
      expect.stringContaining("Gamma"),
    ]);
    expect(wrapper.get("[role=status]").classes()).toContain("sr-only");

    await wrapper.setProps({ matchedValues: ["missing"] });
    expect(wrapper.get("[role=status]").text()).toContain("No matches");
    expect(wrapper.get("[role=status]").classes()).not.toContain("sr-only");

    await wrapper.get('button[aria-label="Clear filter"]').trigger("click");
    await nextTick();
    expect(onSearchValueChange).toHaveBeenLastCalledWith("");
  });

  it("warns when description and meta lines exceed the display budget", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mount(ChoiceList, {
      props: {
        items: [
          {
            value: "long",
            label: "Long",
            description: helperText("one", { why: "audience", about: "long" }),
            meta: ["two", "three"],
          },
        ],
        ariaLabel: "Options",
      },
    });

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("description and meta lines together"),
    );
    warn.mockRestore();
  });
});
