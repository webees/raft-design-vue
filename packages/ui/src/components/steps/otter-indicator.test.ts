import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import { OtterIndicator } from ".";

describe("OtterIndicator", () => {
  it("draws each step status with the matching mark and class", () => {
    const finish = mount(OtterIndicator, { props: { status: "finish" } });
    expect(finish.classes()).toContain("r-otter-indicator--finish");
    expect(finish.find(".r-otter-indicator__mark--finish").exists()).toBe(true);

    const error = mount(OtterIndicator, { props: { status: "error" } });
    expect(error.classes()).toContain("r-otter-indicator--error");
    expect(error.find(".r-otter-indicator__mark--error").exists()).toBe(true);

    const process = mount(OtterIndicator, { props: { status: "process" } });
    expect(process.get(".r-otter-indicator__mark--process").attributes("r")).toBe("7");

    const wait = mount(OtterIndicator, { props: { status: "wait" } });
    expect(wait.get(".r-otter-indicator__mark--wait").attributes("r")).toBe("4");
  });

  it("keeps decorative accessibility and merges caller classes", () => {
    const wrapper = mount(OtterIndicator, {
      props: { status: "process" },
      attrs: { class: "caller-indicator", "data-testid": "progress" },
    });

    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("data-testid")).toBe("progress");
    expect(wrapper.classes()).toContain("caller-indicator");
  });
});
