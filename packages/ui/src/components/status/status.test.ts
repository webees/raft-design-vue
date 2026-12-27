import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import { PRESENCE_COLOR, type Presence } from "../../lib/presence";
import Status from "./Status.vue";

describe("Status", () => {
  it("paints presence over the variant colour", () => {
    const status = mount(Status, {
      props: { presence: "busy", variant: "default" },
      attrs: { "aria-label": "Busy" },
    });
    const el = status.get('[data-slot="status"]');
    expect(el.attributes("aria-label")).toBe("Busy");
    expect(el.attributes("data-presence")).toBe("busy");
    expect(el.classes()).toContain("[--status-color:var(--presence-busy)]");
  });

  it("falls back to the variant colour", () => {
    const status = mount(Status, { props: { variant: "danger" } });
    expect(status.get('[data-slot="status"]').classes()).toContain(
      "[--status-color:var(--danger)]",
    );
  });

  it.each(Object.keys(PRESENCE_COLOR) as Presence[])(
    "uses only the %s presence colour",
    (presence) => {
      const status = mount(Status, {
        props: { presence, variant: "danger", role: "img", "aria-label": presence },
      });
      const classes = status
        .get('[data-slot="status"]')
        .classes()
        .filter((name) => name.startsWith("[--status-color:"));
      expect(classes).toEqual([`[--status-color:var(--presence-${presence})]`]);
    },
  );

  it("merges size defaults and allows every public attribute to be overridden", () => {
    const status = mount(Status, {
      props: { size: "xs", variant: "success" },
      attrs: {
        class: ["caller-class", { "rounded-full": true }],
        "data-slot": "custom-status",
        "data-size": "caller-size",
        "data-variant": "caller-variant",
        "data-presence": "caller-presence",
        role: "img",
        "aria-label": "Ready",
      },
    });
    const el = status.get('[data-slot="custom-status"]');

    expect(el.attributes("data-size")).toBe("caller-size");
    expect(el.attributes("data-variant")).toBe("caller-variant");
    expect(el.attributes("data-presence")).toBe("caller-presence");
    expect(el.attributes("role")).toBe("img");
    expect(el.attributes("aria-label")).toBe("Ready");
    expect(el.classes()).toEqual(
      expect.arrayContaining(["caller-class", "rounded-full", "size-1.5", "border"]),
    );
    expect(el.classes()).not.toContain("rounded-[2px]");
    expect(el.classes()).not.toContain("border-[1.5px]");
  });

  it("renders a caller element through as and forwards attributes through asChild", () => {
    const asButton = mount(Status, {
      props: { as: "button" },
      attrs: { type: "button", role: "img", "aria-label": "Idle" },
    });
    expect(asButton.element.tagName).toBe("BUTTON");
    expect(asButton.attributes("type")).toBe("button");
    expect(asButton.attributes("aria-label")).toBe("Idle");

    const asChild = mount(Status, {
      props: { asChild: true, presence: "online" },
      attrs: { role: "img", "aria-label": "Online" },
      slots: { default: '<button class="caller-child">Online</button>' },
    });
    const button = asChild.get("button.caller-child");
    expect(button.attributes("data-slot")).toBe("status");
    expect(button.attributes("data-presence")).toBe("online");
    expect(button.attributes("role")).toBe("img");
    expect(button.classes()).toContain("[--status-color:var(--presence-online)]");
  });
});
