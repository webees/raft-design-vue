import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PageLoadingLine } from "./index";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const show = async (wrapper: ReturnType<typeof mount>, ms: number) => {
  vi.advanceTimersByTime(ms);
  await wrapper.vm.$nextTick();
};

describe("PageLoadingLine", () => {
  it("draws nothing within 200ms, then a progressbar that rests at 8%", async () => {
    const wrapper = mount(PageLoadingLine, {
      props: { loading: true, value: null },
      attrs: { "aria-label": "Loading page" },
    });
    await show(wrapper, 199);
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(false);
    await show(wrapper, 1);
    const line = wrapper.find('[role="progressbar"]');
    expect(line.attributes("aria-label")).toBe("Loading page");
    expect(line.attributes("aria-valuenow")).toBeUndefined();
    expect(wrapper.find('[data-slot="page-loading-line-fill"]').attributes("style")).toContain(
      "width: 8%",
    );
  });

  it("moves forward only, stops at 95% while loading, then fills and fades", async () => {
    const wrapper = mount(PageLoadingLine, { props: { loading: true, value: 40 } });
    await show(wrapper, 200);
    const fill = () => wrapper.find('[data-slot="page-loading-line-fill"]').attributes("style");
    expect(fill()).toContain("width: 40%");
    await wrapper.setProps({ value: 25 });
    expect(fill()).toContain("width: 40%");
    await wrapper.setProps({ value: 100 });
    expect(fill()).toContain("width: 95%");
    await wrapper.setProps({ loading: false });
    expect(fill()).toContain("width: 100%");
    await show(wrapper, 200);
    expect(wrapper.find('[role="progressbar"]').attributes("data-fading")).toBe("");
    await show(wrapper, 200);
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(false);
  });

  it("goes at once on failure and never draws a load shorter than 200ms", async () => {
    const failed = mount(PageLoadingLine, { props: { loading: true, value: 50 } });
    await show(failed, 200);
    await failed.setProps({ loading: false, failed: true });
    expect(failed.find('[role="progressbar"]').exists()).toBe(false);

    const quick = mount(PageLoadingLine, { props: { loading: true } });
    await show(quick, 120);
    await quick.setProps({ loading: false, value: 100 });
    await show(quick, 1000);
    expect(quick.find('[role="progressbar"]').exists()).toBe(false);
  });

  it("uses clamped progress values and lets callers override the root attributes", async () => {
    const wrapper = mount(PageLoadingLine, {
      props: { loading: true, value: 0 },
      attrs: {
        role: "region",
        "data-slot": "custom-loading-line",
        "data-fading": "custom",
        "aria-label": "Route transition",
        style: { color: "red" },
      },
    });
    await show(wrapper, 200);
    const root = wrapper.find('[role="region"]');
    expect(root.attributes("data-slot")).toBe("custom-loading-line");
    expect(root.attributes("data-fading")).toBe("custom");
    expect(root.attributes("aria-valuenow")).toBe("8");
    expect(root.element.getAttribute("style")).toContain("color: red");
  });
});
