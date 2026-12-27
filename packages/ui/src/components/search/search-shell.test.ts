import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";

import ScrollArea from "../scroll-area/ScrollArea.vue";
import { SearchShellRoot, SearchShellViewport } from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("SearchShell", () => {
  it("renders the configured frame element with caller attributes", () => {
    const wrapper = mount(SearchShellRoot, {
      props: { as: "section", edge: "attached", class: "caller-frame" },
      attrs: { "aria-label": "Search results", "data-testid": "frame" },
      slots: { default: "Results" },
    });

    expect(wrapper.element.tagName).toBe("SECTION");
    expect(wrapper.attributes("data-slot")).toBe("search-shell-root");
    expect(wrapper.attributes("aria-label")).toBe("Search results");
    expect(wrapper.classes()).toContain("caller-frame");
    expect(wrapper.text()).toBe("Results");
  });

  it("renders the viewport as a contained scroll area", () => {
    const wrapper = mount(SearchShellViewport, {
      props: { class: "caller-viewport" },
      attrs: { "data-testid": "viewport" },
      slots: { default: () => h("p", null, "Matches") },
    });

    expect(wrapper.attributes("data-slot")).toBe("search-shell-viewport");
    expect(wrapper.attributes("data-testid")).toBe("viewport");
    expect(wrapper.classes()).toContain("caller-viewport");
    expect(wrapper.text()).toBe("Matches");
  });

  it("lets caller attributes override shell defaults", () => {
    const root = mount(SearchShellRoot, {
      attrs: { "data-slot": "caller-shell" },
      slots: { default: "Results" },
    });
    const viewport = mount(SearchShellViewport, {
      attrs: { "data-slot": "caller-viewport", overscroll: "auto" },
    });

    expect(root.attributes("data-slot")).toBe("caller-shell");
    expect(viewport.attributes("data-slot")).toBe("caller-viewport");
    expect(viewport.findComponent(ScrollArea).props("overscroll")).toBe("auto");
    root.unmount();
    viewport.unmount();
  });
});
