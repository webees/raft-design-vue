import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";

import {
  SidebarItemAside,
  SidebarItemChannelIcon,
  SidebarItemContent,
  SidebarItemCount,
  SidebarItemCountSeparator,
  SidebarItemIcon,
  SidebarItemIndicator,
  SidebarItemMeta,
  SidebarItemMetaIcon,
  SidebarItemStatus,
  SidebarItemSubtitle,
  SidebarItemTitle,
  SidebarMenuAside,
  SidebarMenuCount,
  SidebarMenuIcon,
  SidebarMenuTitle,
} from "./sidebar-parts";

it("renders every sidebar part with its public slot and forwarded content", () => {
  const cases = [
    [SidebarMenuIcon, "sidebar-menu-icon", "span"],
    [SidebarMenuTitle, "sidebar-menu-title", "span"],
    [SidebarMenuAside, "sidebar-menu-aside", "span"],
    [SidebarMenuCount, "sidebar-menu-count", "span"],
    [SidebarItemIcon, "sidebar-item-icon", "span"],
    [SidebarItemChannelIcon, "sidebar-item-channel-icon", "span"],
    [SidebarItemContent, "sidebar-item-content", "span"],
    [SidebarItemTitle, "sidebar-item-title", "span"],
    [SidebarItemSubtitle, "sidebar-item-subtitle", "span"],
    [SidebarItemMeta, "sidebar-item-meta", "span"],
    [SidebarItemStatus, "sidebar-item-status", "span"],
    [SidebarItemIndicator, "sidebar-item-indicator", "span"],
    [SidebarItemMetaIcon, "sidebar-item-meta-icon", "span"],
    [SidebarItemAside, "sidebar-item-aside", "span"],
    [SidebarItemCount, "sidebar-item-count", "span"],
  ] as const;

  for (const [component, slot, tag] of cases) {
    const defaultWrapper = mount(component, {
      slots: { default: "<span>Content</span>" },
    });
    expect(defaultWrapper.attributes("data-slot")).toBe(slot);
    expect(defaultWrapper.element.tagName.toLowerCase()).toBe(tag);
    expect(defaultWrapper.text()).toContain("Content");

    const customWrapper = mount(component, {
      attrs: { class: "caller-class", "data-slot": "caller-slot" },
      slots: { default: "<span>Content</span>" },
    });

    expect(customWrapper.attributes("data-slot")).toBe("caller-slot");
    expect(customWrapper.classes()).toContain("caller-class");
    expect(customWrapper.text()).toContain("Content");
  }

  const stacked = mount(SidebarItemContent, {
    props: { stacked: true },
    slots: { default: "Thread" },
  });
  expect(stacked.classes()).toContain("flex-1");
  expect(stacked.classes()).not.toContain("flex");

  const separator = mount(SidebarItemCountSeparator);
  expect(separator.attributes("data-slot")).toBe("sidebar-item-count-separator");
  expect(separator.attributes("aria-hidden")).toBe("true");
  expect(separator.text()).toBe("·");

  const customSeparator = mount(SidebarItemCountSeparator, {
    slots: { default: "/" },
  });
  expect(customSeparator.text()).toBe("/");
});
