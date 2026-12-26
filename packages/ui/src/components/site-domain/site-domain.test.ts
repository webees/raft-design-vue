import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { SiteDomain } from "./SiteDomain";

describe("SiteDomain", () => {
  it("truncates from the start in a right-to-left box around a left-to-right bdi", () => {
    const host = "accounts.example.sign-in.account-recovery.evil-example.net";
    const wrapper = mount(SiteDomain, { props: { host }, attrs: { class: "text-callout" } });
    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.attributes("data-slot")).toBe("site-domain");
    for (const name of ["truncate", "[direction:rtl]", "text-left", "min-w-0", "text-callout"]) {
      expect(wrapper.classes()).toContain(name);
    }
    const bdi = wrapper.find("bdi");
    expect(bdi.attributes("dir")).toBe("ltr");
    expect(bdi.text()).toBe(host);
  });

  it("draws the host as given and forwards other attributes", () => {
    const wrapper = mount(SiteDomain, {
      props: { host: "xn--bcher-kva.example:8443" },
      attrs: {
        title: "https://example.com/a",
        "data-testid": "head-domain",
        "data-slot": "site-domain-custom",
        class: ["caller-class", { "font-bold": true }],
      },
    });
    expect(wrapper.text()).toBe("xn--bcher-kva.example:8443");
    expect(wrapper.attributes("title")).toBe("https://example.com/a");
    expect(wrapper.attributes("data-testid")).toBe("head-domain");
    expect(wrapper.attributes("data-slot")).toBe("site-domain-custom");
    expect(wrapper.classes()).toEqual(expect.arrayContaining(["caller-class", "font-bold"]));
    expect(wrapper.element.children).toHaveLength(1);
  });
});
