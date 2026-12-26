import { mount } from "@vue/test-utils";
import { nextTick, ref } from "vue";
import { describe, expect, it } from "vitest";
import { Card, CardContent, CardFooter, CardHeader, CardSubtitle, CardTitle } from "./index";

describe("Card", () => {
  it("renders slots with variant styling", () => {
    const wrapper = mount(Card, { slots: { default: "body" } });
    expect(wrapper.attributes("data-slot")).toBe("card");
    expect(wrapper.classes()).toContain("border-line-hairline");
  });

  it("composes the header and content", () => {
    const Host = defineComponent({
      render() {
        return h(Card, { variant: "inset" }, () => [
          h(CardHeader, () => h(CardTitle, () => "Title")),
          h(CardContent, () => "Body"),
          h(CardFooter, () => "Footer"),
        ]);
      },
    });
    const wrapper = mount(Host);
    expect(wrapper.find("[data-slot=card-title]").text()).toBe("Title");
    expect(wrapper.find("[data-slot=card-content]").text()).toBe("Body");
    expect(wrapper.find("[data-slot=card-footer]").text()).toBe("Footer");
    expect(wrapper.find("[data-slot=card]").classes()).toContain("border-line-hairline");
  });

  it("keeps card variant context reactive", async () => {
    const variant = ref<"default" | "option">("default");
    const Host = defineComponent({
      setup: () => ({ variant }),
      render() {
        return h(Card, { variant: variant.value }, () => [
          h(CardTitle, () => "Title"),
          h(CardSubtitle, () => "Subtitle"),
        ]);
      },
    });
    const wrapper = mount(Host);
    const root = wrapper.find("[data-slot=card]");
    expect(root.classes()).toContain("rounded-container");
    expect(wrapper.find("[data-slot=card-title]").classes()).toContain("text-card-title");
    expect(wrapper.find("[data-slot=card-subtitle]").classes()).toContain("text-callout");

    variant.value = "option";
    await nextTick();
    expect(root.classes()).toContain("rounded-control");
    expect(root.classes()).not.toContain("rounded-container");
    expect(wrapper.find("[data-slot=card-title]").classes()).toContain("text-callout");
    expect(wrapper.find("[data-slot=card-subtitle]").classes()).toContain("text-footnote");
  });

  it("supports polymorphic roots and parts with attribute overrides", () => {
    const wrapper = mount(Card, {
      props: { as: "section" },
      attrs: {
        "data-slot": "custom-card",
        "data-variant": "custom",
        class: { "custom-card-class": true },
      },
      slots: {
        default: () => h(CardTitle, { as: "h3", "data-slot": "custom-title" }, () => "Heading"),
      },
    });
    const root = wrapper.find("section");
    expect(root.attributes("data-slot")).toBe("custom-card");
    expect(root.attributes("data-variant")).toBe("custom");
    expect(root.classes()).toContain("custom-card-class");
    const title = wrapper.find("h3");
    expect(title.attributes("data-slot")).toBe("custom-title");
    expect(title.text()).toBe("Heading");

    const asChild = mount(Card, {
      slots: {
        default: () =>
          h(CardTitle, { asChild: true }, () => h("h4", { class: "child-title" }, "Child heading")),
      },
    });
    const child = asChild.find("h4");
    expect(child.classes()).toContain("child-title");
    expect(child.classes()).toContain("font-sans");
    expect(child.attributes("data-slot")).toBe("card-title");
  });
});
