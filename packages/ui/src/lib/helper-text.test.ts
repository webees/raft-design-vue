import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";

import { helperText, helperTextContent, helperTextSlot, isHelperText } from "./helper-text";

describe("helperText", () => {
  it("acts as both a branded value and a renderable component", () => {
    const value = helperText("Visible explanation", {
      why: "audience",
      about: "workspace",
    });

    expect(isHelperText(value)).toBe(true);
    expect(helperTextContent(value)).toBe("Visible explanation");
    expect(mount(value).text()).toBe("Visible explanation");
  });

  it("recognizes a HelperText component VNode in slot children", () => {
    const value = helperText("Rendered in a slot", {
      why: "recovery",
      about: "invite",
    });

    expect(helperTextSlot("Description", [h(value)])).toEqual({
      children: "Rendered in a slot",
      "data-why": "recovery",
      "data-about": "invite",
    });
  });
});
