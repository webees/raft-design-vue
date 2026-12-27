import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import { helperText } from "../../lib/helper-text";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateContent,
  EmptyStateDescription,
  EmptyStateIcon,
  EmptyStateTitle,
} from "./parts";

describe("EmptyState", () => {
  it("renders a composed empty state", () => {
    const wrapper = mount({
      render: () =>
        h(EmptyState, null, {
          default: () =>
            h(EmptyStateContent, null, {
              default: () => [
                h(EmptyStateIcon, null, { default: () => "icon" }),
                h(EmptyStateTitle, null, { default: () => "No tasks yet" }),
                h(EmptyStateDescription, null, {
                  default: () =>
                    h(
                      helperText("Create your first project.", {
                        why: "recovery",
                        about: "project",
                      }),
                    ),
                }),
                h(EmptyStateActions, null, { default: () => "action" }),
              ],
            }),
        }),
    });

    expect(wrapper.attributes("data-slot")).toBe("empty-state");
    expect(wrapper.text()).toContain("No tasks yet");
    expect(wrapper.text()).toContain("Create your first project.");
    expect(wrapper.find("[data-slot=empty-state-icon]").attributes("aria-hidden")).toBe("true");
    expect(wrapper.find("[data-slot=empty-state-description]").attributes("data-why")).toBe(
      "recovery",
    );
    expect(wrapper.find("[data-slot=empty-state-actions]").text()).toBe("action");
  });

  it("forwards polymorphic props and caller overrides", () => {
    const wrapper = mount(EmptyState, {
      props: {
        as: "section",
        class: "custom",
        "data-slot": "custom-empty",
        "data-testid": "empty",
      },
      slots: {
        default: () => ["content"],
      },
    });

    expect(wrapper.element.tagName).toBe("SECTION");
    expect(wrapper.attributes("data-slot")).toBe("custom-empty");
    expect(wrapper.attributes("data-testid")).toBe("empty");
    expect(wrapper.classes()).toContain("custom");
    expect(wrapper.classes()).toContain("flex");
    expect(wrapper.attributes("class")?.match(/\bcustom\b/g)).toHaveLength(1);
  });

  it("lets callers override icon aria-hidden and data-slot", () => {
    const wrapper = mount(EmptyStateIcon, {
      props: { "aria-hidden": "false", "data-slot": "custom-icon" },
      slots: { default: () => "icon" },
    });

    expect(wrapper.attributes("aria-hidden")).toBe("false");
    expect(wrapper.attributes("data-slot")).toBe("custom-icon");
  });

  it("renders helper text why and about metadata", () => {
    const wrapper = mount({
      components: { EmptyStateDescription },
      setup: () => ({
        description: helperText("Create your first project.", {
          why: "recovery",
          about: "project",
        }),
      }),
      template: `
        <EmptyStateDescription>
          <component :is="description" />
        </EmptyStateDescription>
      `,
    });

    expect(wrapper.text()).toBe("Create your first project.");
    expect(wrapper.attributes("data-why")).toBe("recovery");
    expect(wrapper.attributes("data-about")).toBe("project");
  });

  it("supports asChild without dropping caller attributes", () => {
    const wrapper = mount(EmptyStateTitle, {
      props: { asChild: true, "data-testid": "title" },
      slots: { default: () => h("h2", "No tasks") },
    });

    expect(wrapper.element.tagName).toBe("H2");
    expect(wrapper.attributes("data-slot")).toBe("empty-state-title");
    expect(wrapper.attributes("data-testid")).toBe("title");
  });
});
