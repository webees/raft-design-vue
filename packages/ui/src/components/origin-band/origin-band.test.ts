import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import * as OriginBandParts from "./parts";

describe("OriginBand", () => {
  it("renders its slots with caller overrides preserved", () => {
    const wrapper = mount(OriginBandParts.OriginBand, {
      attrs: { class: "custom-band", "data-slot": "custom-origin" },
      slots: {
        default: () => [
          mount(OriginBandParts.OriginBandSource, {
            slots: {
              default: () =>
                mount(OriginBandParts.OriginBandName, { slots: { default: "Acme" } }).html(),
            },
          }).html(),
          mount(OriginBandParts.OriginBandRelation, {
            slots: { default: "External" },
          }).html(),
        ],
      },
    });
    expect(wrapper.attributes("data-slot")).toBe("custom-origin");
    expect(wrapper.classes()).toContain("custom-band");
    expect(wrapper.text()).toContain("Acme");
    expect(wrapper.text()).toContain("External");
  });
});
