import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";

import {
  SidebarHeader,
  SidebarItemThreadCount,
  SidebarList,
  SidebarSection,
  SidebarSectionAttention,
  SidebarSectionControls,
  SidebarSectionDisclosure,
  SidebarSectionEmpty,
  SidebarSectionHeader,
  SidebarSectionTrailing,
} from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Sidebar presentational parts", () => {
  it("renders the header with all mask layers and forwards root attributes", () => {
    const wrapper = mount(SidebarHeader, {
      attrs: {
        class: "caller-header",
        "data-testid": "header",
        id: "workspace-header",
      },
      slots: { default: "Workspace" },
    });

    expect(wrapper.attributes("data-slot")).toBe("sidebar-header");
    expect(wrapper.attributes("id")).toBe("workspace-header");
    expect(wrapper.attributes("data-testid")).toBe("header");
    expect(wrapper.classes()).toContain("caller-header");
    expect(wrapper.findAll('[data-slot="sidebar-header-mask-layer"]')).toHaveLength(3);
    expect(wrapper.text()).toContain("Workspace");
  });

  it("connects section disclosure, controls, list, empty and thread-count parts", () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            SidebarSection,
            { "data-testid": "section", defaultOpen: true },
            {
              default: () => [
                h(
                  SidebarSectionHeader,
                  {
                    chevronAtEnd: true,
                    class: "caller-section-header",
                    id: "inbox-section",
                  },
                  {
                    default: () => [
                      h(
                        SidebarSectionDisclosure,
                        { class: "caller-disclosure" },
                        { default: () => "Inbox" },
                      ),
                      h(
                        SidebarSectionControls,
                        { class: "caller-controls" },
                        {
                          default: () => [
                            h(SidebarSectionAttention, {
                              class: "caller-attention",
                              "data-testid": "attention",
                              size: "sm",
                              variant: "muted",
                            }),
                            h(
                              SidebarSectionTrailing,
                              { class: "caller-trailing" },
                              { default: () => "12" },
                            ),
                          ],
                        },
                      ),
                    ],
                  },
                ),
                h(
                  SidebarList,
                  { class: "caller-list" },
                  {
                    default: () => [
                      h(
                        SidebarItemThreadCount,
                        { "data-testid": "thread-count", label: "unread threads" },
                        { default: () => "3" },
                      ),
                    ],
                  },
                ),
                h(
                  SidebarSectionEmpty,
                  { class: "caller-empty" },
                  { default: () => "No matching conversations" },
                ),
              ],
            },
          );
      },
    });

    const wrapper = mount(Host, { attachTo: document.body });
    const section = wrapper.get('[data-testid="section"]');
    expect(section.attributes("data-slot")).toBe("sidebar-section");
    expect(section.attributes("data-state")).toBe("open");

    const header = wrapper.get("#inbox-section");
    expect(header.attributes("data-slot")).toBe("sidebar-section-header");
    expect(header.attributes("data-chevron-at-end")).toBe("");
    expect(header.classes()).toContain("caller-section-header");

    expect(wrapper.get(".caller-disclosure").attributes("data-slot")).toBe(
      "sidebar-section-disclosure",
    );
    expect(wrapper.get(".caller-controls").attributes("data-slot")).toBe(
      "sidebar-section-controls",
    );
    expect(wrapper.get(".caller-trailing").attributes("data-slot")).toBe(
      "sidebar-section-trailing",
    );
    expect(wrapper.get(".caller-list").attributes("data-slot")).toBe("sidebar-list");
    expect(wrapper.get(".caller-empty").attributes("data-slot")).toBe("sidebar-section-empty");

    const attention = wrapper.get('[data-testid="attention"]');
    expect(attention.attributes("data-slot")).toBe("status");
    expect(attention.classes()).toContain("caller-attention");

    const threadCount = wrapper.get('[data-testid="thread-count"]');
    expect(threadCount.attributes("data-slot")).toBe("sidebar-item-thread-count");
    expect(threadCount.text()).toContain("3");
    expect(threadCount.text()).toContain("unread threads");
    expect(threadCount.find("svg").exists()).toBe(true);

    wrapper.unmount();
  });
});
