import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { formatTimecode, timecodeDateTime } from "./format-timecode";
import { Timecode, TimecodeCurrent, TimecodeDuration } from "./parts";

describe("formatTimecode", () => {
  it("reads m:ss.mmm, adds hours and drops milliseconds at seconds precision", () => {
    expect(formatTimecode(42.567)).toBe("0:42.567");
    expect(formatTimecode(135)).toBe("2:15.000");
    expect(formatTimecode(59.9996)).toBe("1:00.000");
    expect(formatTimecode(3723.004)).toBe("1:02:03.004");
    expect(formatTimecode(42.567, { precision: "seconds" })).toBe("0:42");
    expect(formatTimecode(3599.9, { precision: "seconds" })).toBe("59:59");
    expect(formatTimecode(Number.NaN)).toBe("0:00.000");
    expect(formatTimecode(-3)).toBe("0:00.000");
  });

  it("reads as an ISO 8601 duration", () => {
    expect(timecodeDateTime(42.567)).toBe("PT42.567S");
    expect(timecodeDateTime(3723.004)).toBe("PT1H2M3.004S");
    expect(timecodeDateTime(0)).toBe("PT0S");
  });
});

describe("Timecode", () => {
  it("passes its precision down to current and duration", () => {
    const wrapper = mount({
      components: { Timecode, TimecodeCurrent, TimecodeDuration },
      template:
        '<Timecode precision="seconds" class="custom"><TimecodeCurrent :value="42.567" /><TimecodeDuration :value="135" /></Timecode>',
    });
    const root = wrapper.find('[data-slot="timecode"]');
    expect(root.classes()).toContain("tabular-nums");
    expect(root.classes()).toContain("custom");
    const times = wrapper.findAll("time");
    expect(times[0]?.text()).toBe("0:42");
    expect(times[0]?.attributes("datetime")).toBe("PT42.567S");
    expect(times[1]?.element.textContent).toBe(" / 2:15");
    expect(times[1]?.classes()).toContain("text-foreground-hint");
    expect(times[1]?.find("span").attributes("aria-hidden")).toBe("true");
  });

  it("supports a component root and keeps timecode text authoritative", () => {
    const CustomRoot = defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h("em", { "data-custom-root": "" }, slots.default?.()),
    });
    const wrapper = mount(Timecode, {
      props: { as: CustomRoot, precision: "seconds" },
      slots: {
        default: () => h(TimecodeCurrent, { value: 42.567 }, () => "override"),
      },
    });
    expect(wrapper.find("em[data-custom-root]").exists()).toBe(true);
    expect(wrapper.text()).toBe("0:42");
  });
});
