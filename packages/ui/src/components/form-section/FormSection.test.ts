import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import { helperText } from "../../lib/helper-text";
import FormSection from "./FormSection.vue";

describe("FormSection", () => {
  it("renders a titled section with optional status and description", () => {
    const wrapper = mount(FormSection, {
      props: {
        title: "Profile",
        description: helperText("How people find you", { why: "audience", about: "profile" }),
      },
      slots: { status: "<span data-test='status'>Required</span>", default: "<input />" },
    });

    expect(wrapper.attributes("data-slot")).toBe("form-section");
    expect(wrapper.get("h3").text()).toBe("Profile");
    expect(wrapper.get("[data-slot='form-section-head'] p").text()).toBe("How people find you");
    expect(wrapper.get("[data-slot='form-section-description']").attributes("data-why")).toBe(
      "audience",
    );
    expect(wrapper.find("[data-test='status']").exists()).toBe(true);
    expect(wrapper.find("input").exists()).toBe(true);
  });

  it("omits the description when none is provided", () => {
    const wrapper = mount(FormSection, { props: { title: "Details" } });
    expect(wrapper.find("[data-slot='form-section-head'] p").exists()).toBe(false);
  });

  it("forwards extra attributes to the section element", () => {
    const wrapper = mount(FormSection, {
      props: { title: "Details" },
      attrs: { id: "profile-section", "data-testid": "section" },
    });
    const section = wrapper.get("section");

    expect(section.attributes("id")).toBe("profile-section");
    expect(section.attributes("data-testid")).toBe("section");
    expect(section.attributes("data-slot")).toBe("form-section");
  });

  it("renders VNode props and lets callers replace root attributes and class", () => {
    const wrapper = mount(FormSection, {
      props: {
        title: h("strong", { "data-test": "title" }, "Profile"),
        status: h("i", { "data-test": "status" }, "Complete"),
        as: "article",
      },
      attrs: {
        class: "caller-class",
        role: "region",
        "aria-label": "Profile settings",
        "data-slot": "custom-section",
      },
    });

    expect(wrapper.element.tagName).toBe("ARTICLE");
    expect(wrapper.attributes("role")).toBe("region");
    expect(wrapper.attributes("aria-label")).toBe("Profile settings");
    expect(wrapper.attributes("data-slot")).toBe("custom-section");
    expect(wrapper.classes().filter((name) => name === "caller-class")).toHaveLength(1);
    expect(wrapper.get("[data-test='title']").text()).toBe("Profile");
    expect(wrapper.get("[data-test='status']").text()).toBe("Complete");
  });

  it("updates props and root elements reactively", async () => {
    const wrapper = mount(FormSection, {
      props: {
        title: "First",
        as: "section",
        description: helperText("One", { why: "consequence", about: "first" }),
      },
    });
    await wrapper.setProps({
      title: "Second",
      as: "div",
      description: helperText("Two", { why: "recovery", about: "second" }),
    });
    await nextTick();

    expect(wrapper.element.tagName).toBe("DIV");
    expect(wrapper.get("h3").text()).toBe("Second");
    expect(wrapper.get("[data-slot='form-section-description']").text()).toBe("Two");
    expect(wrapper.get("[data-slot='form-section-description']").attributes("data-why")).toBe(
      "recovery",
    );
  });
});
