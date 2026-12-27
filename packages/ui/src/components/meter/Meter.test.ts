import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Meter from "./Meter.vue";
import { MeterHeader, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "./parts";

const Harness = defineComponent({
  components: {
    RaftMeter: Meter,
    MeterHeader,
    MeterLabel,
    MeterValue,
    MeterTrack,
    MeterIndicator,
  },
  props: { used: { type: Number, default: 62 }, valueText: { type: String, default: "62% used" } },
  template: `
    <RaftMeter :used="used" :value-text="valueText" aria-label="Daily usage">
      <MeterHeader>
        <MeterLabel>Daily usage</MeterLabel>
        <MeterValue />
      </MeterHeader>
      <MeterTrack><MeterIndicator /></MeterTrack>
    </RaftMeter>
  `,
});

describe("Meter", () => {
  it("exposes meter semantics and the provider's value text", () => {
    const wrapper = mount(Harness);
    expect(wrapper.attributes("role")).toBe("meter");
    expect(wrapper.attributes("aria-valuenow")).toBe("62");
    expect(wrapper.attributes("aria-valuemax")).toBe("100");
    expect(wrapper.attributes("aria-valuetext")).toBe("62% used");
    expect(wrapper.find("[data-slot='meter-value']").text()).toBe("62% used");
  });

  it("fills the track from the clamped share", () => {
    const wrapper = mount(Harness, { props: { used: 150 } });
    const indicator = wrapper.find("[data-slot='meter-indicator']");
    expect(indicator.attributes("style")).toContain("width: 100%");
    expect(wrapper.attributes("aria-valuenow")).toBe("100");
    expect(wrapper.attributes("data-level")).toBe("full");
  });

  it("takes the warning tone at warnAt", () => {
    const wrapper = mount(Harness, { props: { used: 80 } });
    expect(wrapper.attributes("data-level")).toBe("high");
    expect(wrapper.classes()).toContain("[--meter-indicator:var(--warning)]");
  });

  it("registers a caller-supplied label id and lets caller attributes win", async () => {
    const wrapper = mount(
      defineComponent({
        components: { Meter, MeterLabel, MeterValue },
        props: { labelId: { type: String, required: true } },
        template: `
          <Meter :used="40" :value-text="labelId" role="progressbar" aria-valuetext="override"
            aria-valuenow="3" data-slot="custom-meter" data-level="custom">
            <MeterLabel :id="labelId" role="heading">Usage</MeterLabel>
            <MeterValue />
          </Meter>
        `,
      }),
      { props: { labelId: "usage-label" } },
    );
    await nextTick();
    expect(wrapper.attributes("role")).toBe("progressbar");
    expect(wrapper.attributes("aria-valuetext")).toBe("override");
    expect(wrapper.attributes("aria-valuenow")).toBe("3");
    expect(wrapper.attributes("data-slot")).toBe("custom-meter");
    expect(wrapper.attributes("data-level")).toBe("custom");
    expect(wrapper.attributes("aria-labelledby")).toBe("usage-label");
    expect(wrapper.find("[data-slot='meter-label']").attributes("id")).toBe("usage-label");
    expect(wrapper.find("[data-slot='meter-label']").attributes("role")).toBe("heading");

    await wrapper.setProps({ labelId: "updated-label" });
    await nextTick();
    expect(wrapper.attributes("aria-labelledby")).toBe("updated-label");
  });

  it("always renders valueText and keeps the label association in sync", async () => {
    const wrapper = mount(
      defineComponent({
        components: { Meter, MeterLabel, MeterValue },
        template: `
          <Meter :used="40" value-text="40% used">
            <MeterLabel id="usage-label">Usage</MeterLabel>
            <MeterValue />
            <MeterValue aria-hidden="false" data-slot="custom-value">override</MeterValue>
          </Meter>
        `,
      }),
    );
    await nextTick();
    const values = wrapper.findAll("[data-slot='meter-value'], [data-slot='custom-value']");
    expect(values.map((value) => value.text())).toEqual(["40% used", "40% used"]);
    expect(values[0]?.attributes("aria-hidden")).toBe("true");
    expect(values[1]?.attributes("aria-hidden")).toBe("false");
    expect(wrapper.find("[data-slot='meter-label']").attributes("role")).toBe("presentation");
    expect(wrapper.attributes("aria-labelledby")).toBe("usage-label");
    expect(wrapper.text()).toContain("Usage");
  });

  it("lets caller attributes override generated part semantics", () => {
    const wrapper = mount(Meter, {
      props: { used: 62, valueText: "62% used" },
      slots: {
        default: () => [
          h(
            MeterLabel,
            {
              id: "custom-label",
              role: "heading",
              "aria-hidden": "false",
              style: { color: "red" },
            },
            () => "Usage",
          ),
          h(MeterValue, {
            id: "custom-value",
            role: "note",
            "aria-hidden": "false",
            style: { opacity: "0.5" },
          }),
          h(MeterTrack, null, {
            default: () => h(MeterIndicator, { id: "custom-indicator", role: "img" }),
          }),
        ],
      },
    });
    const label = wrapper.find("[data-slot='meter-label']");
    expect(label.attributes()).toMatchObject({
      id: "custom-label",
      role: "heading",
      "aria-hidden": "false",
    });
    expect((label.element as HTMLElement).style.color).toBe("red");
    const value = wrapper.find("[data-slot='meter-value']");
    expect(value.attributes()).toMatchObject({
      id: "custom-value",
      role: "note",
      "aria-hidden": "false",
    });
    expect((value.element as HTMLElement).style.opacity).toBe("0.5");
    const indicator = wrapper.find("[data-slot='meter-indicator']");
    expect(indicator.attributes()).toMatchObject({ id: "custom-indicator", role: "img" });
  });

  it("merges indicator styles and matches zero-maximum semantics", () => {
    const wrapper = mount(Meter, {
      props: { used: 0, max: 0, valueText: "0%" },
      slots: {
        default: () => [
          h(MeterTrack, null, {
            default: () => h(MeterIndicator, { style: { width: "12%", opacity: 0.5 } }),
          }),
        ],
      },
    });
    const indicator = wrapper.find("[data-slot='meter-indicator']");
    const style = (indicator.element as HTMLElement).style;
    expect(style.width).toBe("12%");
    expect(style.height).toBe("inherit");
    expect(style.insetInlineStart).toBe("0px");
    expect(style.opacity).toBe("0.5");
    expect(wrapper.attributes("data-level")).toBe("full");
    expect(wrapper.find("span[role='presentation']").text()).toBe("x");
  });
});
