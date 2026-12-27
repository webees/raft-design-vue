import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { FilterChip, FilterChipLabel } from "./parts";
import FilterChipRow from "./FilterChipRow.vue";
import FilterChipRemove from "./FilterChipRemove.vue";
import FilterChipTrigger from "./FilterChipTrigger.vue";

describe("FilterChip", () => {
  it("renders an applied filter with a labelled reset control", () => {
    const Harness = defineComponent({
      components: { FilterChip, FilterChipLabel, FilterChipRemove },
      template: `
        <FilterChip>
          <FilterChipLabel>Status: Open</FilterChipLabel>
          <FilterChipRemove label="Clear status filter" />
        </FilterChip>
      `,
    });
    const wrapper = mount(Harness);
    expect(wrapper.attributes("data-slot")).toBe("filter-chip");
    expect(wrapper.text()).toContain("Status: Open");
    const remove = wrapper.find("[data-slot='filter-chip-remove']");
    expect(remove.attributes("aria-label")).toBe("Clear status filter");
    expect(remove.attributes("type")).toBe("button");
  });

  it("preserves caller overrides for row semantics and remove labels", () => {
    const row = mount(FilterChipRow, {
      props: { ariaLabel: "Custom row" },
      attrs: { role: "region", "data-slot": "custom-row" },
      slots: {
        default: () => h(FilterChipRemove, { label: "Dismiss", "aria-label": "Custom remove" }),
      },
    });
    expect(row.attributes("role")).toBe("region");
    expect(row.attributes("aria-label")).toBe("Custom row");
    expect(row.attributes("data-slot")).toBe("custom-row");
    expect(row.get("[data-slot='filter-chip-remove']").attributes("aria-label")).toBe(
      "Custom remove",
    );
  });

  it("keeps native trigger type and base-ui disabled semantics for polymorphic buttons", async () => {
    const onClick = vi.fn();
    const wrapper = mount(FilterChipTrigger, {
      props: { as: "span", disabled: true },
      attrs: { onClick },
      slots: { default: "Open" },
    });
    expect(wrapper.attributes("role")).toBe("button");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
    expect(wrapper.attributes("tabindex")).toBe("-1");
    await wrapper.trigger("click");
    await wrapper.trigger("keydown", { key: "Enter" });
    expect(onClick).not.toHaveBeenCalled();

    const native = mount(FilterChipTrigger, {
      props: { type: "submit" },
      slots: { default: "Open" },
    });
    expect(native.attributes("type")).toBe("button");
  });

  it("renders string and array values passed to the row end slot", () => {
    const text = mount(FilterChipRow, {
      props: { ariaLabel: "Filters", end: "Clear all" },
    });
    expect(text.get("[data-slot='filter-chip-row-end']").text()).toBe("Clear all");

    const nodes = mount(FilterChipRow, {
      props: {
        ariaLabel: "Filters",
        end: [h("span", "One"), h("span", "Two")],
      },
    });
    expect(nodes.get("[data-slot='filter-chip-row-end']").text()).toBe("OneTwo");
  });
});
