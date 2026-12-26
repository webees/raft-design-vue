import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import KbdButton from "./KbdButton.vue";
import KbdButtonCaret from "./KbdButtonCaret.vue";
import { KbdButtonPlaceholder } from "./parts";

describe("KbdButton", () => {
  it("is a native button that names its shortcut", () => {
    const wrapper = mount(KbdButton, {
      attrs: { "aria-label": "Change the shortcut for Search", "aria-keyshortcuts": "Meta+K" },
      slots: { default: "<kbd data-slot='kbd'>⌘K</kbd>" },
    });
    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("button");
    expect(wrapper.attributes("aria-keyshortcuts")).toBe("Meta+K");
    expect(wrapper.attributes("data-recording")).toBeUndefined();
  });

  it("marks recording and invalid states", () => {
    const Harness = defineComponent({
      components: { KbdButton, KbdButtonPlaceholder, KbdButtonCaret },
      template: `
        <KbdButton recording invalid aria-label="Recording a shortcut">
          <KbdButtonPlaceholder>Press keys</KbdButtonPlaceholder>
          <KbdButtonCaret />
        </KbdButton>
      `,
    });
    const wrapper = mount(Harness);
    expect(wrapper.attributes("data-recording")).toBe("");
    expect(wrapper.attributes("data-invalid")).toBe("");
    expect(wrapper.find("[data-slot='kbd-button-placeholder']").text()).toBe("Press keys");
    expect(wrapper.find("[data-slot='kbd-button-caret']").attributes("aria-hidden")).toBe("true");
  });

  it("lets callers override native button and marker attributes", () => {
    const wrapper = mount({
      components: { KbdButton, KbdButtonCaret },
      template: `
        <KbdButton
          type="submit"
          data-slot="custom-kbd"
          data-recording="caller"
          aria-label="Shortcut"
        >
          <KbdButtonCaret data-slot="custom-caret" aria-hidden="false" />
        </KbdButton>
      `,
    });
    expect(wrapper.attributes("type")).toBe("submit");
    expect(wrapper.attributes("data-slot")).toBe("custom-kbd");
    expect(wrapper.attributes("data-recording")).toBe("caller");
    const caret = wrapper.get('[data-slot="custom-caret"]');
    expect(caret.attributes("aria-hidden")).toBe("false");
  });

  it("blocks keyboard and click activation when rendered as a disabled non-button", async () => {
    const onClick = vi.fn();
    const wrapper = mount(KbdButton, {
      props: { as: "span", disabled: true },
      attrs: { onClick },
      slots: { default: "⌘K" },
    });
    expect(wrapper.attributes("role")).toBe("button");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
    expect(wrapper.attributes("tabindex")).toBe("-1");
    await wrapper.trigger("click");
    await wrapper.trigger("keydown", { key: "Enter" });
    expect(onClick).not.toHaveBeenCalled();
  });
});
