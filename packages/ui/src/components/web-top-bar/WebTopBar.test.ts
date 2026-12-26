import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { WebTopBarCenter, WebTopBarEnd, WebTopBarRoot, WebTopBarStart } from "./parts";

describe("WebTopBar", () => {
  it("renders a three-column frame bar", () => {
    const wrapper = mount(WebTopBarRoot, {
      slots: {
        default: () => [
          h(WebTopBarStart, () => "Start"),
          h(WebTopBarCenter, () => "Search"),
          h(WebTopBarEnd, () => "End"),
        ],
      },
    });

    expect(wrapper.attributes("data-slot")).toBe("web-top-bar-root");
    expect(wrapper.classes().join(" ")).toContain("grid-cols-[1fr_auto_1fr]");
    expect(wrapper.get("[data-slot=web-top-bar-start]").text()).toBe("Start");
    expect(wrapper.get("[data-slot=web-top-bar-center]").text()).toBe("Search");
    expect(wrapper.get("[data-slot=web-top-bar-end]").text()).toBe("End");
  });

  it("supports polymorphic rendering and caller attribute overrides", () => {
    const wrapper = mount(WebTopBarRoot, {
      props: { as: "header" },
      attrs: {
        "data-slot": "app-top-bar",
        class: ["caller-class"],
        "aria-label": "Workspace",
      },
      slots: { default: "Top bar" },
    });
    expect(wrapper.element.tagName).toBe("HEADER");
    expect(wrapper.attributes("data-slot")).toBe("app-top-bar");
    expect(wrapper.attributes("aria-label")).toBe("Workspace");
    expect(wrapper.classes()).toContain("caller-class");
  });

  it("merges asChild props onto the caller element", () => {
    const wrapper = mount(WebTopBarRoot, {
      props: { asChild: true },
      attrs: { "data-slot": "composed-top-bar" },
      slots: { default: '<section class="composed">Top bar</section>' },
    });
    expect(wrapper.get(".composed").attributes("data-slot")).toBe("composed-top-bar");
    expect(wrapper.get(".composed").classes()).toContain("grid");
  });
});
