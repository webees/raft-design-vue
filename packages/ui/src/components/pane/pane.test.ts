import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { PaneRoot, PaneToolRow } from "./index";
import TooltipProvider from "../tooltip/TooltipProvider.vue";
import { defineComponent, h } from "vue";

describe("Pane", () => {
  it("marks the focused pane and renders body, toolbar and optional menu", () => {
    const wrapper = mount({
      components: { PaneRoot, PaneToolRow, TooltipProvider },
      template: `
        <TooltipProvider>
          <PaneRoot focused data-testid="pane">
            <PaneToolRow label="Document tools" menu-label="More actions">
              <button type="button">Bold</button>
              <template #menu><div role="menuitem">Rename</div></template>
            </PaneToolRow>
          </PaneRoot>
          <PaneRoot />
        </TooltipProvider>
      `,
    });
    const panes = wrapper.findAll('[data-slot="pane"]');
    expect(panes[0]?.attributes("data-focused")).toBe("");
    expect(panes[1]?.attributes("data-focused")).toBeUndefined();

    const row = wrapper.find('[data-slot="pane-tool-row"]');
    expect(row.attributes("data-slot")).toBe("pane-tool-row");
    expect(wrapper.find('[aria-label="Document tools"]').exists()).toBe(true);
    expect(wrapper.find("[data-pane-tool-row-menu]").attributes("aria-label")).toBe("More actions");
  });

  it("accepts a component as its root and merges array classes", () => {
    const CustomRoot = defineComponent({ render: () => h("section") });
    const wrapper = mount(PaneRoot, {
      props: { as: CustomRoot },
      attrs: { class: ["custom-a", { "custom-b": true }] },
    });
    expect(wrapper.element.tagName).toBe("SECTION");
    expect(wrapper.classes()).toContain("custom-a");
    expect(wrapper.classes()).toContain("custom-b");
  });
});
