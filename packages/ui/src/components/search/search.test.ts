import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import {
  SearchEntityResultDescription,
  SearchEntityResultSubtitle,
  SearchEntityResultTitle,
} from "./index";

describe("SearchEntityResult text parts", () => {
  it("keeps the upstream data slot while exposing the renamed subtitle part", () => {
    const wrapper = mount(SearchEntityResultSubtitle, {
      attrs: { "data-slot": "caller-slot" },
      props: { muted: true },
      slots: { default: "Away" },
    });

    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.attributes("data-slot")).toBe("caller-slot");
    expect(wrapper.attributes("data-muted")).toBe("");
    expect(wrapper.text()).toBe("Away");
  });

  it("defaults title and subtitle to a non-muted state", () => {
    const title = mount(SearchEntityResultTitle, { slots: { default: "Team" } });
    const subtitle = mount(SearchEntityResultSubtitle, {
      attrs: { "data-slot": undefined },
      slots: { default: "Online" },
    });

    expect(title.attributes("data-muted")).toBeUndefined();
    expect(subtitle.attributes("data-slot")).toBe("search-entity-result-description");
    expect(subtitle.attributes("data-muted")).toBeUndefined();
  });

  it("keeps the previous description name as an equivalent deprecated alias", () => {
    expect(SearchEntityResultDescription).toBe(SearchEntityResultSubtitle);
  });
});
