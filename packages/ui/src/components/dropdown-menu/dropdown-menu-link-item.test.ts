import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";

import { DropdownMenu, DropdownMenuContent, DropdownMenuLinkItem, DropdownMenuTrigger } from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("DropdownMenuLinkItem", () => {
  it("renders links with current-page semantics and a selected indicator", () => {
    const Host = defineComponent({
      render: () =>
        h(
          DropdownMenu,
          { open: true },
          {
            default: () => [
              h(DropdownMenuTrigger, null, { default: () => "Language" }),
              h(
                DropdownMenuContent,
                { forceMount: true },
                {
                  default: () => [
                    h(
                      DropdownMenuLinkItem,
                      {
                        current: true,
                        href: "/a",
                        class: "caller-link",
                        "data-testid": "current-link",
                        "aria-current": "step",
                        "data-slot": "caller-link-item",
                      },
                      { default: () => "English" },
                    ),
                    h(
                      DropdownMenuLinkItem,
                      { href: "/zh/a", "data-testid": "other-link" },
                      { default: () => "简体中文" },
                    ),
                  ],
                },
              ),
            ],
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    const current = document.body.querySelector<HTMLAnchorElement>('[data-testid="current-link"]');
    const other = document.body.querySelector<HTMLAnchorElement>('[data-testid="other-link"]');

    expect(current?.getAttribute("href")).toBe("/a");
    expect(current?.getAttribute("aria-current")).toBe("step");
    expect(current?.getAttribute("data-slot")).toBe("caller-link-item");
    expect(current?.hasAttribute("data-checked")).toBe(true);
    expect(current?.classList.contains("caller-link")).toBe(true);
    expect(current?.querySelector("svg")).not.toBeNull();

    expect(other?.getAttribute("href")).toBe("/zh/a");
    expect(other?.getAttribute("aria-current")).toBeNull();
    expect(other?.hasAttribute("data-checked")).toBe(false);
    expect(other?.querySelector("svg")).toBeNull();

    wrapper.unmount();
    expect(document.body.querySelector('[data-testid="current-link"]')).toBeNull();
  });

  it("blocks navigation and exposes disabled state for disabled links", () => {
    const Host = defineComponent({
      render: () =>
        h(
          DropdownMenu,
          { open: true },
          {
            default: () => [
              h(DropdownMenuTrigger, null, { default: () => "Open" }),
              h(
                DropdownMenuContent,
                { forceMount: true },
                {
                  default: () =>
                    h(
                      DropdownMenuLinkItem,
                      {
                        disabled: true,
                        href: "/disabled",
                        "data-testid": "disabled-link",
                      },
                      { default: () => "Disabled" },
                    ),
                },
              ),
            ],
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    const link = document.body.querySelector<HTMLAnchorElement>('[data-testid="disabled-link"]');
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });

    expect(link?.getAttribute("aria-disabled")).toBe("true");
    expect(link?.hasAttribute("data-disabled")).toBe(true);
    expect(link?.dispatchEvent(event)).toBe(false);
    expect(event.defaultPrevented).toBe(true);

    wrapper.unmount();
  });
});
