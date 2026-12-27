import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";

import Ellipsis from "./Ellipsis.vue";
import EllipsisToggle from "./EllipsisToggle.vue";
import TooltipProvider from "../tooltip/TooltipProvider.vue";

enableAutoUnmount(afterEach);

describe("Ellipsis", () => {
  it("renders inline content with its line clamp style", () => {
    const wrapper = mount(TooltipProvider, {
      slots: {
        default: () => h(Ellipsis, { lines: 2 }, { default: () => "Long text" }),
      },
    });
    const root = wrapper.findComponent(Ellipsis);
    expect(root.attributes("data-slot")).toBe("ellipsis");
    expect(root.attributes("style")).toContain("--ellipsis-lines: 2");
  });

  it("toggles an after link through the shared context", async () => {
    const wrapper = mount(TooltipProvider, {
      slots: {
        default: () =>
          h(
            Ellipsis,
            { lines: 2 },
            {
              default: () => "Long text",
              after: () => h(EllipsisToggle, () => "More"),
            },
          ),
      },
    });
    const toggle = wrapper.find("[data-slot='text-link']");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("true");
  });

  it("preserves caller styles for one line and sets the clamp only for multiline", () => {
    const single = mount(Ellipsis, {
      props: {
        lines: 1,
        tooltip: false,
        style: [{ color: "red" }, { "--ellipsis-lines": "5" }],
      },
      slots: { default: () => "One line" },
    });
    expect(single.attributes("style")).toContain("color: red");
    expect(single.attributes("style")).toContain("--ellipsis-lines: 5");

    single.unmount();

    const multi = mount(Ellipsis, {
      props: {
        lines: 2,
        tooltip: false,
        style: [{ color: "blue" }, { "--ellipsis-lines": "5" }],
      },
      slots: { default: () => "Two lines" },
    });
    expect(multi.attributes("style")).toContain("color: blue");
    expect(multi.attributes("style")).toContain("--ellipsis-lines: 2");
    expect(multi.attributes("style")).not.toContain("--ellipsis-lines: 5");
  });

  it("keeps caller slot, id and class overrides on the root", () => {
    const wrapper = mount(Ellipsis, {
      props: {
        class: "caller-class",
        "data-slot": "caller-ellipsis",
        id: "caller-id",
        tooltip: false,
      },
      slots: { default: () => "Customized" },
    });
    expect(wrapper.attributes("data-slot")).toBe("caller-ellipsis");
    expect(wrapper.attributes("id")).toBe("caller-id");
    expect(wrapper.classes().filter((name) => name === "caller-class")).toHaveLength(1);
  });

  it("throws when a toggle is used outside an ellipsis", () => {
    expect(() => mount(EllipsisToggle)).toThrow(/inside an Ellipsis/);
  });
});
