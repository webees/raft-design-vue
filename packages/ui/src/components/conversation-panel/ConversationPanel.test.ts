import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import {
  ConversationPanelBody,
  ConversationPanelContent,
  ConversationPanelEmptyState,
  ConversationPanelEmptyStateBrand,
  ConversationPanelEmptyStateBrandMark,
  ConversationPanelFooter,
  ConversationPanelRoot,
  ConversationPanelTabs,
} from ".";

describe("ConversationPanel", () => {
  it("composes a full-height conversation column", () => {
    const wrapper = mount(ConversationPanelRoot, {
      slots: {
        default: () => [
          h(ConversationPanelTabs, () => "Tabs"),
          h(ConversationPanelContent, () => [
            h(ConversationPanelBody, () => "Messages"),
            h(ConversationPanelFooter, () => "Composer"),
          ]),
        ],
      },
    });
    expect(wrapper.attributes("data-slot")).toBe("conversation-panel-root");
    expect(wrapper.attributes("data-edge")).toBe("inset");
    expect(wrapper.find("[data-slot=conversation-panel-tabs]").text()).toBe("Tabs");
    expect(wrapper.find("[data-slot=conversation-panel-body]").text()).toBe("Messages");
    expect(wrapper.find("[data-slot=conversation-panel-footer]").text()).toBe("Composer");
  });

  it("renders the upstream empty state hierarchy", () => {
    const wrapper = mount(ConversationPanelEmptyState, {
      slots: {
        default: () => [
          h(ConversationPanelEmptyStateBrand, () => [
            h(ConversationPanelEmptyStateBrandMark, () => h("svg", { "data-test": "mark" })),
          ]),
          h("span", "Pick a conversation"),
        ],
      },
    });
    expect(wrapper.find("[data-slot=conversation-panel-empty-state]").exists()).toBe(true);
    expect(wrapper.find("[data-slot=conversation-panel-empty-state-brand]").exists()).toBe(true);
    expect(wrapper.find("[data-slot=conversation-panel-empty-state-brand-mark]").exists()).toBe(
      true,
    );
    expect(wrapper.text()).toContain("Pick a conversation");
  });

  it("forwards class and supports asChild", () => {
    const wrapper = mount(ConversationPanelContent, {
      attrs: { class: "custom" },
      props: { asChild: true },
      slots: { default: () => h("main", "Content") },
    });
    expect(wrapper.element.tagName).toBe("MAIN");
    expect(wrapper.classes()).toContain("custom");
  });

  it("renders the upstream default tags and keeps panel part slots stable", () => {
    const root = mount(ConversationPanelRoot, {
      attrs: {
        "aria-label": "Launch week",
        "data-slot": "custom-root",
        class: "custom-root",
      },
    });
    const body = mount(ConversationPanelBody, {
      attrs: { id: "messages", "data-slot": "custom-body", class: "custom-body" },
    });
    const footer = mount(ConversationPanelFooter, {
      attrs: { id: "composer", "data-slot": "custom-footer", class: "custom-footer" },
    });

    expect(root.element.tagName).toBe("SECTION");
    expect(root.attributes("aria-label")).toBe("Launch week");
    expect(root.attributes("data-slot")).toBe("conversation-panel-root");
    expect(root.classes()).toEqual(
      expect.arrayContaining(["custom-root", "bg-layer-canvas", "group/panel-frame"]),
    );

    expect(body.element.tagName).toBe("DIV");
    expect(body.attributes("id")).toBe("messages");
    expect(body.attributes("data-slot")).toBe("conversation-panel-body");
    expect(body.classes()).toEqual(expect.arrayContaining(["custom-body", "relative", "min-h-0"]));

    expect(footer.element.tagName).toBe("DIV");
    expect(footer.attributes("id")).toBe("composer");
    expect(footer.attributes("data-slot")).toBe("conversation-panel-footer");
    expect(footer.classes()).toEqual(expect.arrayContaining(["custom-footer", "pt-0"]));
  });

  it("lets useRender-style parts override data-slot while retaining caller classes", () => {
    const wrapper = mount(ConversationPanelTabs, {
      attrs: { "data-slot": "custom-tabs", class: "custom-tabs" },
      slots: { default: () => "Tabs" },
    });

    expect(wrapper.attributes("data-slot")).toBe("custom-tabs");
    expect(wrapper.classes()).toEqual(expect.arrayContaining(["custom-tabs", "shrink-0"]));
  });
});
