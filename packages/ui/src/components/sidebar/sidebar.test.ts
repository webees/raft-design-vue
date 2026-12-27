import { mount } from "@vue/test-utils";
import { CollapsibleRoot } from "reka-ui";
import { afterEach, describe, expect, it, vi } from "vitest";

import SidebarContent from "./SidebarContent.vue";
import SidebarItem from "./SidebarItem.vue";
import SidebarSection from "./SidebarSection.vue";
import SidebarSectionChevron from "./SidebarSectionChevron.vue";
import SidebarSectionEndChevron from "./SidebarSectionEndChevron.vue";
import { SidebarItemContent, SidebarItemCountSeparator } from "./sidebar-parts";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Sidebar", () => {
  it("applies a caller class once and keeps other attrs", () => {
    const wrapper = mount(SidebarSection, {
      attrs: {
        class: "x-sidebar",
        id: "section",
        "data-slot": "custom-section",
        "data-testid": "section",
      },
    });

    const root = wrapper.element as HTMLElement;
    expect(root.tagName).toBe("SECTION");
    expect(root.dataset.slot).toBe("custom-section");
    expect(root.className.split(/\s+/).filter((name) => name === "x-sidebar")).toHaveLength(1);
    expect(root.id).toBe("section");
    expect(root.dataset.testid).toBe("section");
  });

  it("keeps the desktop scroll-area slot fixed while forwarding content attrs once", () => {
    const wrapper = mount(SidebarContent, {
      attrs: {
        class: "x-content",
        id: "content",
        "data-slot": "custom-content",
        "data-testid": "content",
      },
    });

    expect(wrapper.findAll(".x-content")).toHaveLength(1);
    const viewport = wrapper.find("[data-slot=sidebar-content]");
    expect(viewport.exists()).toBe(true);
    expect(viewport.attributes("id")).toBe("content");
    expect(viewport.attributes("data-testid")).toBe("content");
    expect(wrapper.find("[data-slot=custom-content]").exists()).toBe(false);
  });

  it("omits the default tone attribute on sidebar items", () => {
    const defaultTone = mount(SidebarItem);
    const explicitDefault = mount(SidebarItem, { props: { tone: "default" } });
    const muted = mount(SidebarItem, { props: { tone: "muted" } });

    expect(defaultTone.attributes("data-tone")).toBeUndefined();
    expect(explicitDefault.attributes("data-tone")).toBeUndefined();
    expect(muted.attributes("data-tone")).toBe("muted");
  });

  it("forwards sidebar content attrs in the native mobile viewport too", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const wrapper = mount(SidebarContent, {
      attrs: {
        class: "x-content",
        id: "content",
        "data-slot": "custom-content",
        "data-testid": "content",
      },
    });

    expect(wrapper.findAll(".x-content")).toHaveLength(1);
    const viewport = wrapper.find("#content");
    expect(viewport.attributes("id")).toBe("content");
    expect(viewport.attributes("data-slot")).toBe("custom-content");
    expect(viewport.attributes("data-testid")).toBe("content");
  });

  it("applies the stacked item content recipe", () => {
    const stacked = mount(SidebarItemContent, { props: { stacked: true } });
    expect(stacked.classes()).toContain("flex-1");
    expect(stacked.classes()).not.toContain("flex");
  });

  it("renders the count separator with an aria-hidden dot default", () => {
    const wrapper = mount(SidebarItemCountSeparator);
    expect(wrapper.text()).toBe("·");
    expect(wrapper.attributes("aria-hidden")).toBe("true");
  });

  it("puts chevron attrs on the icon rather than its wrapper", () => {
    const wrapper = mount(SidebarSectionChevron, {
      attrs: { class: "x-chevron", "data-testid": "chevron" },
    });
    const icon = wrapper.find("[data-slot=sidebar-section-chevron]");
    expect(icon.classes()).toContain("x-chevron");
    expect(icon.attributes("data-testid")).toBe("chevron");
    expect(wrapper.classes()).not.toContain("x-chevron");
  });

  it("prevents focus loss before forwarding the caller mousedown handler", () => {
    const onMousedown = vi.fn((event: MouseEvent) => event.defaultPrevented);
    const wrapper = mount(
      {
        components: { CollapsibleRoot, SidebarSectionEndChevron },
        setup: () => ({ onMousedown }),
        template: `
          <CollapsibleRoot>
            <SidebarSectionEndChevron @mousedown="onMousedown" />
          </CollapsibleRoot>
        `,
      },
      { attachTo: document.body },
    );

    const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    wrapper.get("[data-end-chevron]").element.dispatchEvent(event);

    expect(onMousedown).toHaveBeenCalledTimes(1);
    expect(onMousedown.mock.results[0]?.value).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    wrapper.unmount();
  });
});
