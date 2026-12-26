import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import MessageActionCard from "./MessageActionCard.vue";
import MessageActionCardCollapseTrigger from "./MessageActionCardCollapseTrigger.vue";
import MessageActionCardContent from "./MessageActionCardContent.vue";
import MessageActionCardStatus from "./MessageActionCardStatus.vue";
import {
  MessageActionCardActions,
  MessageActionCardHeaderIcon,
  MessageActionCardNotice,
  MessageActionCardScopeListViewport,
} from "./message-action-card-parts";

describe("MessageActionCard", () => {
  it("puts the collapsible state and the group on the card itself", () => {
    const wrapper = mount(MessageActionCard, {
      slots: {
        default: `
          <MessageActionCardCollapseTrigger />
          <MessageActionCardContent><p>Details</p></MessageActionCardContent>
        `,
      },
      global: { components: { MessageActionCardCollapseTrigger, MessageActionCardContent } },
    });

    const card = wrapper.find("[data-slot=message-action-card]");
    expect(card.classes()).toContain("group/action-card");
    expect(card.attributes("data-state")).toBe("open");
  });

  it("toggles the card state from the collapse trigger", async () => {
    const wrapper = mount(MessageActionCard, {
      slots: {
        default: `
          <MessageActionCardCollapseTrigger />
          <MessageActionCardContent><p>Details</p></MessageActionCardContent>
        `,
      },
      global: { components: { MessageActionCardCollapseTrigger, MessageActionCardContent } },
    });

    await wrapper.find("[data-slot=message-action-card-collapse-trigger]").trigger("click");
    await nextTick();

    expect(wrapper.find("[data-slot=message-action-card]").attributes("data-state")).toBe("closed");
  });

  it("renders default icons, notice text wrapping, action layout, and scrolling scopes", () => {
    const icon = mount(MessageActionCardHeaderIcon);
    const notice = mount(MessageActionCardNotice, { slots: { default: () => "Saved" } });
    const customNotice = mount(MessageActionCardNotice, {
      props: { icon: h("b", "!") },
      attrs: { "data-slot": "custom-notice" },
      slots: { default: () => "Custom" },
    });
    const actions = mount(MessageActionCardActions, { slots: { default: () => "Go" } });
    const viewport = mount(MessageActionCardScopeListViewport, {
      attrs: { "aria-label": "Scopes" },
      slots: { default: () => h("span", "repo") },
    });
    const status = mount(MessageActionCardStatus, {
      props: { variant: "busy" },
      slots: { default: () => "Working" },
    });

    expect(icon.find("svg").exists()).toBe(true);
    expect(icon.attributes("aria-hidden")).toBe("true");
    expect(notice.find("svg").exists()).toBe(true);
    expect(notice.get("span").text()).toBe("Saved");
    expect(customNotice.attributes("data-slot")).toBe("custom-notice");
    expect(customNotice.find("svg").exists()).toBe(false);
    expect(actions.classes()).toEqual(expect.arrayContaining(["flex", "justify-end"]));
    expect(viewport.attributes("data-slot")).toBe("message-action-card-scope-list-viewport");
    expect(viewport.find("[data-slot=scroll-area-content]").classes()).toContain("stack-y-1.5");
    expect(status.classes()).toContain("before:bg-presence-busy");
  });
});
