import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import DescriptionList from "./DescriptionList.vue";
import { DescriptionDetails, DescriptionItem, DescriptionTerm } from "./parts";

describe("DescriptionList", () => {
  it("renders semantic term and details pairs", () => {
    const wrapper = mount(DescriptionList, {
      props: { direction: "horizontal" },
      slots: {
        default: () =>
          h(DescriptionItem, () => [
            h(DescriptionTerm, () => "Owner"),
            h(DescriptionDetails, () => "Ada"),
          ]),
      },
    });

    expect(wrapper.attributes("data-slot")).toBe("description-list");
    expect(wrapper.attributes("data-direction")).toBe("horizontal");
    expect(wrapper.get("dt").text()).toBe("Owner");
    expect(wrapper.get("dd").text()).toBe("Ada");
    expect(wrapper.find("[data-slot='description-item']").exists()).toBe(true);
  });

  it("forwards element overrides and custom slot/layout attributes", () => {
    const wrapper = mount(DescriptionList, {
      props: {
        as: "section",
        class: "custom-class",
      },
      attrs: {
        "data-slot": "custom-list",
        "data-direction": "custom",
      },
      slots: {
        default: () =>
          h(DescriptionItem, { asChild: true, "data-slot": "item" }, () => h("article", "Fact")),
      },
    });

    expect(wrapper.element.tagName).toBe("SECTION");
    expect(wrapper.attributes("data-slot")).toBe("custom-list");
    expect(wrapper.attributes("data-direction")).toBe("custom");
    expect(wrapper.classes().filter((name) => name === "custom-class")).toHaveLength(1);
    expect(wrapper.get("article").attributes("data-slot")).toBe("item");
  });

  it("clears stacked state when the horizontal layout is disabled", async () => {
    const wrapper = mount(DescriptionList, {
      props: { direction: "horizontal" },
      slots: {
        default: () =>
          h(DescriptionItem, () => [
            h(DescriptionTerm, () => "Owner"),
            h(DescriptionDetails, () => "Ada"),
          ]),
      },
    });
    wrapper.element.setAttribute("data-stacked", "");

    await wrapper.setProps({ direction: "vertical" });

    expect(wrapper.attributes("data-stacked")).toBeUndefined();
  });
});
