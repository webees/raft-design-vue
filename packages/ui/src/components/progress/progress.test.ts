import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h, nextTick } from "vue";

import Progress from "./Progress.vue";
import ProgressIndicator from "./ProgressIndicator.vue";
import { ProgressValue } from "./parts";

describe("Progress", () => {
  it("renders a determinate bar", () => {
    const wrapper = mount(Progress, { props: { modelValue: 40 } });
    expect(wrapper.attributes("data-slot")).toBe("progress");
    expect(wrapper.find("[data-slot=progress-track]").exists()).toBe(true);
    expect(wrapper.find("[data-slot=progress-indicator]").exists()).toBe(true);
  });

  it("wires its label, formatted value and indicator fill", async () => {
    const wrapper = mount(Progress, {
      props: { modelValue: 40, max: 200 },
      slots: {
        label: () => "Uploading",
        value: () => [],
      },
    });
    await nextTick();

    const root = wrapper.get('[role="progressbar"]');
    const label = wrapper.get('[data-slot="progress-label"]');
    const value = wrapper.get('[data-slot="progress-value"]');
    const indicator = wrapper.get('[data-slot="progress-indicator"]');

    expect(root.attributes("aria-labelledby")).toBe(label.attributes("id"));
    expect(root.attributes("aria-label")).toBeUndefined();
    expect(root.attributes("aria-valuetext")).toBe("20%");
    expect(label.attributes("role")).toBe("presentation");
    expect(label.attributes("data-progressing")).toBe("");
    expect(value.text()).toBe("20%");
    expect(value.attributes("aria-hidden")).toBe("true");
    expect(value.attributes("data-progressing")).toBe("");
    expect(wrapper.get('[data-slot="progress-track"]').attributes("data-progressing")).toBe("");
    expect(indicator.attributes("style")).toContain("width: 20%");
    expect(root.attributes("data-progressing")).toBe("");
  });

  it("supports min, locale, format and custom value text", async () => {
    const valueTextArgs: [string, number | null][] = [];
    const wrapper = mount(Progress, {
      props: {
        modelValue: 125,
        min: 100,
        max: 200,
        locale: "de-DE",
        format: { style: "decimal", minimumFractionDigits: 2, maximumFractionDigits: 2 },
        getAriaValueText: (formatted, value) => {
          valueTextArgs.push([formatted, value]);
          return `${formatted} / ${value}`;
        },
      },
      slots: {
        label: () => "Download",
        value: () => [],
      },
    });
    await nextTick();

    const root = wrapper.get('[role="progressbar"]');
    expect(root.attributes("aria-valuemin")).toBe("100");
    expect(root.attributes("aria-valuemax")).toBe("200");
    expect(root.attributes("aria-valuenow")).toBe("125");
    expect(root.attributes("aria-valuetext")).toBe("125,00 / 125");
    expect(valueTextArgs).toEqual([["125,00", 125]]);
    expect(wrapper.get('[data-slot="progress-value"]').text()).toBe("125,00");
    expect(wrapper.get('[data-slot="progress-indicator"]').attributes("style")).toContain(
      "width: 25%",
    );
  });

  it("clamps values to the range and exposes completion state", async () => {
    const wrapper = mount(Progress, {
      props: { modelValue: 250, min: 100, max: 200 },
      slots: { value: () => [] },
    });
    await nextTick();

    const root = wrapper.get('[role="progressbar"]');
    expect(root.attributes("aria-valuenow")).toBe("200");
    expect(root.attributes("aria-valuetext")).toBe("100%");
    expect(root.attributes("data-complete")).toBe("");
    expect(root.attributes("data-progressing")).toBeUndefined();
    expect(wrapper.get('[data-slot="progress-value"]').text()).toBe("100%");
    expect(wrapper.get('[data-slot="progress-track"]').attributes("data-complete")).toBe("");
    expect(wrapper.get('[data-slot="progress-indicator"]').attributes("data-complete")).toBe("");
    expect(wrapper.get('[data-slot="progress-indicator"]').attributes("style")).toContain(
      "width: 100%",
    );
  });

  it("marks indeterminate progress", () => {
    const wrapper = mount(Progress, { props: { modelValue: null } });
    const indicator = wrapper.find("[data-slot=progress-indicator]");
    const root = wrapper.find('[role="progressbar"]');
    expect(indicator.attributes("data-indeterminate")).toBe("");
    expect(indicator.attributes("style")).toBeUndefined();
    expect(root.attributes("aria-valuenow")).toBeUndefined();
    expect(root.attributes("aria-valuetext")).toBe("indeterminate progress");
    expect(root.attributes("data-indeterminate")).toBe("");
  });

  it("passes scoped value information to ProgressValue slots", () => {
    const wrapper = mount(Progress, {
      props: { modelValue: 75, min: 50, max: 150 },
      slots: {
        default: () =>
          h(ProgressValue, null, {
            default: (slot: { formattedValue: string; value: number }) =>
              `${slot.formattedValue}:${slot.value}`,
          }),
      },
    });
    expect(wrapper.get('[data-slot="progress-value"]').text()).toBe("25%:75");

    const indeterminate = mount(Progress, {
      props: { modelValue: null },
      slots: {
        default: () =>
          h(ProgressValue, null, {
            default: (slot: { formattedValue: string }) => slot.formattedValue,
          }),
      },
    });
    expect(indeterminate.get('[data-slot="progress-value"]').text()).toBe("indeterminate");
  });

  it("includes the visually hidden NVDA reading aid", () => {
    const wrapper = mount(Progress, { props: { modelValue: 40 } });
    const marker = wrapper.get('span[role="presentation"]');
    expect(marker.text()).toBe("x");
    expect(marker.attributes("aria-hidden")).toBeUndefined();
    const style = (marker.element as HTMLElement).style;
    expect(style.position).toBe("fixed");
    expect(style.clipPath).toBe("inset(50%)");
    expect(style.whiteSpace).toBe("nowrap");
  });

  it("lets callers override root and indicator metadata", () => {
    const wrapper = mount(Progress, {
      attrs: {
        class: "custom-root",
        "data-slot": "custom-progress",
        "data-size": "custom",
        "data-variant": "custom",
        "aria-valuetext": "Custom",
        "aria-valuenow": "42",
        "aria-labelledby": "caller-label",
      },
      slots: {
        default: () =>
          h(ProgressIndicator, {
            "data-slot": "custom-indicator",
            "data-indeterminate": "caller",
          }),
      },
    });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(["custom-root", "group/progress"]));
    expect(wrapper.attributes("data-slot")).toBe("custom-progress");
    expect(wrapper.attributes("data-size")).toBe("custom");
    expect(wrapper.attributes("data-variant")).toBe("custom");
    expect(wrapper.attributes("aria-valuetext")).toBe("Custom");
    expect(wrapper.attributes("aria-valuenow")).toBe("42");
    expect(wrapper.attributes("aria-labelledby")).toBe("caller-label");
    const indicator = wrapper.get('[data-slot="custom-indicator"]');
    expect(indicator.attributes("data-indeterminate")).toBe("caller");
  });
});
