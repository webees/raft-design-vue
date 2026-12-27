import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import PullToRefreshMaterialProgress from "./PullToRefreshMaterialProgress.vue";

describe("PullToRefreshMaterialProgress", () => {
  it("renders a determinate arc and arrow while pulling", () => {
    const wrapper = mount(PullToRefreshMaterialProgress, {
      props: { state: "pulling", progress: 1 },
    });

    expect(wrapper.attributes("data-state")).toBe("pulling");
    expect(wrapper.attributes("data-armed")).toBe("");
    expect(wrapper.find("[data-material-arc]").exists()).toBe(true);
    expect(wrapper.find("[data-material-arrow]").exists()).toBe(true);
    expect(wrapper.find("[data-material-indeterminate]").exists()).toBe(false);
    expect(wrapper.find("g").attributes("data-armed")).toBe("");
  });

  it("hides the determinate group and shows the indeterminate spinner while refreshing", () => {
    const wrapper = mount(PullToRefreshMaterialProgress, {
      props: { state: "refreshing", progress: 0.25 },
    });

    expect(wrapper.attributes("data-state")).toBe("refreshing");
    expect(wrapper.attributes("data-armed")).toBeUndefined();
    expect(wrapper.find("[data-material-indeterminate]").exists()).toBe(true);
    expect(wrapper.find("[data-material-arc]").exists()).toBe(false);
  });
});
