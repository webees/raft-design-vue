import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ActivityInboxControls,
  ActivityInboxLoadingMore,
  ActivityInboxPanel,
  ActivityInboxSidebar,
  ActivityInboxViewport,
} from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ActivityInbox", () => {
  it("uses div roots and lets callers override render targets and attributes", () => {
    const panel = mount(ActivityInboxPanel, {
      attrs: { "aria-busy": "true", "data-slot": "custom-panel" },
      slots: { default: "Activity" },
    });
    expect(panel.element.tagName).toBe("DIV");
    expect(panel.attributes("aria-busy")).toBe("true");
    expect(panel.attributes("data-slot")).toBe("custom-panel");
    expect(panel.classes()).toContain("h-full");

    const customPanel = mount(ActivityInboxPanel, { attrs: { as: "section" } });
    expect(customPanel.element.tagName).toBe("SECTION");

    const sidebar = mount(ActivityInboxSidebar, {
      attrs: { "aria-label": "Views", as: "nav", "data-slot": "custom-sidebar" },
    });
    expect(sidebar.element.tagName).toBe("NAV");
    expect(sidebar.attributes("aria-label")).toBe("Views");
    expect(sidebar.attributes("data-slot")).toBe("custom-sidebar");

    const controls = mount(ActivityInboxControls, {
      attrs: { class: "custom-controls", "data-slot": "custom-controls" },
    });
    expect(controls.attributes("data-slot")).toBe("custom-controls");
    expect(controls.classes()).toContain("custom-controls");

    const loading = mount(ActivityInboxLoadingMore, {
      attrs: { "data-slot": "custom-loading" },
      slots: { default: "Loading" },
    });
    expect(loading.attributes("data-slot")).toBe("custom-loading");
    expect(loading.text()).toBe("Loading");
  });

  it("forwards viewport attributes, styles and ref to the scrolling element", async () => {
    const wrapper = mount(ActivityInboxViewport, {
      attrs: {
        class: "custom-viewport",
        "data-slot": "custom-viewport",
        id: "activity-list",
        style: "color: red",
        tabindex: "4",
      },
      slots: { default: "<button>Open</button>" },
      attachTo: document.body,
    });
    await nextTick();

    const frame = wrapper.find("[data-slot=activity-inbox-viewport-frame]");
    const viewport = wrapper.find("[data-slot=custom-viewport]");
    expect(frame.attributes("id")).toBeUndefined();
    expect(viewport.attributes("id")).toBe("activity-list");
    expect(viewport.attributes("tabindex")).toBe("4");
    expect(viewport.classes()).toContain("custom-viewport");
    expect(viewport.attributes("style")).toContain("color: red");
    expect((wrapper.vm as unknown as { el: HTMLElement }).el).toBe(viewport.element);
  });

  it("removes the scrolling element from the tab order when it contains focusable controls", async () => {
    const wrapper = mount(ActivityInboxViewport, {
      slots: { default: "<button>Open</button>" },
    });
    const empty = mount(ActivityInboxViewport);
    await nextTick();

    expect(wrapper.find("[data-slot=activity-inbox-viewport]").attributes("tabindex")).toBe("-1");
    expect(
      empty.find("[data-slot=activity-inbox-viewport]").attributes("tabindex"),
    ).toBeUndefined();

    const viewport = empty.find("[data-slot=activity-inbox-viewport]");
    const button = document.createElement("button");
    button.textContent = "Later";
    viewport.element.append(button);
    await vi.waitFor(() => expect(viewport.attributes("tabindex")).toBe("-1"));
    button.remove();
    await vi.waitFor(() => expect(viewport.attributes("tabindex")).toBeUndefined());
  });
});
