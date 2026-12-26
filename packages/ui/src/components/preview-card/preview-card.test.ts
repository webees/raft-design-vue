import { mount } from "@vue/test-utils";
import { vi } from "vitest";
import { describe, expect, it } from "vitest";
import { PreviewCardEyebrow, PreviewCardFooter, PreviewCardHeader, PreviewCardMeta } from "./parts";
import PreviewCard from "./PreviewCard.vue";
import PreviewCardBody from "./PreviewCardBody.vue";
import PreviewCardContent from "./PreviewCardContent.vue";
import PreviewCardTitle from "./PreviewCardTitle.vue";
import { PreviewCardActions, PreviewCardDescription, PreviewCardSeparator } from "./parts";

describe("preview-card", () => {
  it("roots a hover card and renders its slot", () => {
    const wrapper = mount(PreviewCard, { slots: { default: "<span>trigger</span>" } });

    expect(wrapper.text()).toBe("trigger");
  });

  it("lays out the profile head", () => {
    const header = mount(PreviewCardHeader);
    const title = mount(PreviewCardTitle, { slots: { default: "Release notes" } });
    const description = mount(PreviewCardDescription, { slots: { default: "Engineer" } });
    const separator = mount(PreviewCardSeparator);

    expect(header.classes()).toContain("gap-3");
    expect(title.classes()).toContain("text-headline");
    expect(description.attributes("data-slot")).toBe("preview-card-description");
    expect(separator.attributes("role")).toBe("separator");
  });

  it("reuses message card parts for item cards", () => {
    const body = mount(PreviewCardBody);
    const eyebrow = mount(PreviewCardEyebrow, { slots: { default: "APP" } });
    const meta = mount(PreviewCardMeta, { slots: { default: "2 min" } });
    const actions = mount(PreviewCardActions);
    const footer = mount(PreviewCardFooter, { slots: { default: "raft.build" } });

    expect(body.find("[data-slot=scroll-area-content]").classes()).toContain("p-3");
    expect(eyebrow.classes()).toContain("font-mono");
    expect(meta.classes()).toContain("text-callout");
    expect(actions.classes()).toContain("justify-end");
    expect(footer.element.tagName).toBe("P");
    expect(footer.classes()).toContain("border-t");
  });

  it("closes when its anchor is gone", async () => {
    const anchor = document.createElement("button");
    document.body.append(anchor);
    const onUpdateOpen = vi.fn();
    Object.defineProperties(document.documentElement, {
      clientWidth: { configurable: true, value: 800 },
      clientHeight: { configurable: true, value: 600 },
    });
    const wrapper = mount(PreviewCard, {
      attachTo: document.body,
      props: { open: true, "onUpdate:open": onUpdateOpen },
      slots: {
        default: () => h(PreviewCardContent, { anchor }, { default: () => "Preview" }),
      },
    });
    await nextTick();
    await nextTick();
    anchor.remove();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onUpdateOpen).toHaveBeenCalledWith(false);
    wrapper.unmount();
    Object.defineProperties(document.documentElement, {
      clientWidth: { configurable: true, value: 0 },
      clientHeight: { configurable: true, value: 0 },
    });
  });
});
