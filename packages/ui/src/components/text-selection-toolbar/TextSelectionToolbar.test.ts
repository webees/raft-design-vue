import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import TextSelectionToolbar from "./TextSelectionToolbar.vue";
import TextSelectionToolbarButton from "./TextSelectionToolbarButton.vue";
import TextSelectionToolbarSeparator from "./TextSelectionToolbarSeparator.vue";
import { createTextSelectionAnchor } from "./text-selection-anchor";

describe("TextSelectionToolbar", () => {
  it("renders a floating toolbar with buttons and a separator", () => {
    const wrapper = mount(TextSelectionToolbar, {
      slots: {
        default: () => [
          h(TextSelectionToolbarButton, () => "Quote"),
          h(TextSelectionToolbarSeparator),
          h(TextSelectionToolbarButton, () => "Copy"),
        ],
      },
    });

    expect(wrapper.attributes("data-slot")).toBe("text-selection-toolbar");
    expect(wrapper.attributes("role")).toBe("toolbar");
    expect(wrapper.classes().join(" ")).toContain("shadow-float");

    const buttons = wrapper.findAll("[data-slot=text-selection-toolbar-button]");
    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.element.getAttribute("type")).toBe("button");
    expect(wrapper.find("[data-slot=text-selection-toolbar-separator]").exists()).toBe(true);
  });

  it("merges consumer classes", () => {
    const wrapper = mount(TextSelectionToolbar, {
      slots: {
        default: () => h(TextSelectionToolbarButton, { class: "rounded-none" }, () => "Comment"),
      },
    });
    expect(wrapper.get("[data-slot=text-selection-toolbar-button]").classes().join(" ")).toContain(
      "rounded-none",
    );
  });

  it("lets callers override button type and data slots", () => {
    const wrapper = mount({
      components: {
        TextSelectionToolbar,
        TextSelectionToolbarButton,
        TextSelectionToolbarSeparator,
      },
      template: `
        <TextSelectionToolbar data-slot="floating-tools">
          <TextSelectionToolbarButton type="submit" data-slot="quote-action">Quote</TextSelectionToolbarButton>
          <TextSelectionToolbarSeparator data-slot="tool-divider" />
        </TextSelectionToolbar>
      `,
    });

    expect(wrapper.attributes("data-slot")).toBe("floating-tools");
    expect(wrapper.find("[data-slot=quote-action]").attributes("type")).toBe("submit");
    expect(wrapper.find("[data-slot=tool-divider]").exists()).toBe(true);
  });

  it("anchors floating content to the element at the selection focus end", () => {
    const paragraph = document.createElement("p");
    const span = document.createElement("span");
    const text = document.createTextNode("Selected words");
    span.append(text);
    paragraph.append(span);
    document.body.append(paragraph);
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 8);
    const selection = {
      isCollapsed: false,
      rangeCount: 1,
      focusNode: text,
      focusOffset: 8,
      anchorNode: text,
      anchorOffset: 0,
      getRangeAt: () => range,
    } as unknown as Selection;

    const anchor = createTextSelectionAnchor(selection);
    expect(anchor?.contextElement).toBe(span);
    paragraph.remove();
  });
});
