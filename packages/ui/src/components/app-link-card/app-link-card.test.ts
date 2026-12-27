import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import {
  AppLinkCard,
  AppLinkCardActions,
  AppLinkCardBadge,
  AppLinkCardBody,
  AppLinkCardEyebrow,
  AppLinkCardHeader,
  AppLinkCardHost,
  AppLinkCardIcon,
  AppLinkCardMeta,
  AppLinkCardName,
  AppLinkCardPlaceholder,
  AppLinkCardTitle,
} from ".";

const Example = defineComponent({
  render() {
    return h(AppLinkCard, { "aria-labelledby": "title" }, () => [
      h(AppLinkCardHeader, () => [
        h(AppLinkCardIcon, () => "▦"),
        h(AppLinkCardName, () => "Acme"),
        h(AppLinkCardHost, () => "acme.test"),
      ]),
      h(AppLinkCardBody, () => [
        h(AppLinkCardEyebrow, () => "Issue"),
        h(AppLinkCardTitle, { id: "title" }, () => "Ship the release"),
        h(AppLinkCardMeta, () => [h(AppLinkCardBadge, () => "In progress")]),
      ]),
      h(AppLinkCardActions, () => [h("button", "Open")]),
    ]);
  },
});

describe("AppLinkCard", () => {
  it("renders the card frame and every part", () => {
    const wrapper = mount(Example);
    expect(wrapper.find('[data-slot="app-link-card"]').exists()).toBe(true);
    expect(wrapper.find('[data-slot="app-link-card-name"]').text()).toBe("Acme");
    expect(wrapper.find('[data-slot="app-link-card-host"]').text()).toBe("acme.test");
    expect(wrapper.find('[data-slot="app-link-card-title"]').text()).toBe("Ship the release");
    expect(wrapper.find('[data-slot="app-link-card-actions"]').text()).toBe("Open");
  });

  it("keeps the placeholder busy and labelable", () => {
    const wrapper = mount(AppLinkCardPlaceholder, {
      slots: { default: "Header" },
    });
    expect(wrapper.attributes("aria-busy")).toBe("true");
    expect(wrapper.text()).toContain("Header");
  });

  it("lets callers override default attributes without duplicating classes", () => {
    const root = mount(AppLinkCard, {
      attrs: {
        role: "region",
        "data-slot": "custom-card",
        "data-testid": "card",
        class: "caller-class",
      },
    });
    expect(root.attributes("role")).toBe("region");
    expect(root.attributes("data-slot")).toBe("custom-card");
    expect(root.attributes("data-testid")).toBe("card");
    expect(root.classes().filter((name) => name === "caller-class")).toHaveLength(1);

    const actions = mount(AppLinkCardActions, {
      attrs: {
        role: "toolbar",
        "data-slot": "custom-actions",
        "aria-label": "Actions",
      },
    });
    expect(actions.attributes()).toMatchObject({
      role: "toolbar",
      "data-slot": "custom-actions",
      "aria-label": "Actions",
    });

    const placeholder = mount(AppLinkCardPlaceholder, {
      attrs: {
        "data-slot": "custom-placeholder",
        "aria-busy": "false",
        class: "caller-class",
      },
    });
    expect(placeholder.attributes("data-slot")).toBe("custom-placeholder");
    expect(placeholder.attributes("aria-busy")).toBe("false");
    expect(placeholder.classes().filter((name) => name === "caller-class")).toHaveLength(1);

    const host = mount(AppLinkCardHost, {
      attrs: {
        "data-slot": "custom-host",
        "aria-label": "Destination",
        class: "caller-class",
      },
      slots: { default: "stamp.build" },
    });
    expect(host.attributes("data-slot")).toBe("custom-host");
    expect(host.attributes("aria-label")).toBe("Destination");
    expect(host.classes().filter((name) => name === "caller-class")).toHaveLength(1);
  });

  it("applies a custom fill to the badge", () => {
    const wrapper = mount(AppLinkCardBadge, { props: { fill: "#3366ff" } });
    expect(wrapper.attributes("style")).toContain("--badge-fill: #3366ff");
  });

  it("uses no fill or ring for an invalid color and keeps caller styles", () => {
    const plain = mount(AppLinkCardBadge, { props: { fill: "green" } });
    expect(plain.attributes("style")).toBeUndefined();
    expect(plain.attributes("data-slot")).toBe("badge");

    const styled = mount(AppLinkCardBadge, {
      props: { fill: "#3366ff", style: [{ opacity: 0.5 }], class: "caller-badge" },
      attrs: { "data-slot": "custom-badge", "aria-label": "Preview" },
    });
    expect(styled.attributes("data-slot")).toBe("custom-badge");
    expect(styled.attributes("aria-label")).toBe("Preview");
    expect(styled.attributes("style")).toContain("--badge-fill: #3366ff");
    expect(styled.attributes("style")).toContain("opacity: 0.5");
    expect(styled.classes().filter((name) => name === "caller-badge")).toHaveLength(1);
  });

  it("decides the badge ring against the card or popover surface", () => {
    const ring = (surface: "card" | "popover" = "card") =>
      mount(AppLinkCardBadge, {
        props: { fill: "#424242", surface },
      });

    expect(ring().element.style.getPropertyValue("--badge-ring-dark")).toBe("transparent");
    expect(ring("popover").element.style.getPropertyValue("--badge-ring-dark")).toBe(
      "var(--line-hairline)",
    );
  });

  it("keeps runtime attributes after the badge defaults", () => {
    const wrapper = mount(AppLinkCardBadge, {
      props: { variant: "success" },
      attrs: { appearance: "outline" },
    });
    expect(wrapper.attributes("data-appearance")).toBe("outline");
    expect(wrapper.attributes("data-variant")).toBe("success");
  });

  it("keeps the caller class on the badge with and without a fill", () => {
    for (const fill of [undefined, "#3366ff"]) {
      const wrapper = mount(AppLinkCardBadge, { props: { fill, class: "badge-extra" } });
      const classes = wrapper.attributes("class")?.split(/\s+/);
      expect(classes).toContain("badge-extra");
      expect(classes?.filter((name) => name === "badge-extra")).toHaveLength(1);
    }
  });
});
