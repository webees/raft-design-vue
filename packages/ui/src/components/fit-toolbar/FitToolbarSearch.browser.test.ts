import { defineComponent, h } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import TooltipProvider from "../tooltip/TooltipProvider.vue";
import FitToolbar from "./FitToolbar.vue";
import FitToolbarSearch from "./FitToolbarSearch.vue";

const mounted: VueWrapper[] = [];

function mountToolbar(width: number) {
  const host = document.createElement("div");
  host.style.width = `${width}px`;
  document.body.append(host);
  const wrapper = mount(
    defineComponent({
      name: "FitToolbarBrowserHost",
      setup() {
        return () =>
          h(TooltipProvider, null, {
            default: () =>
              h(
                FitToolbar,
                { style: { width: "100%" } },
                {
                  default: () => [
                    h("button", { "data-testid": "before-search", type: "button" }, "Filter"),
                    h(FitToolbarSearch, {
                      clearLabel: "Clear search",
                      collapseOrder: 0,
                      placeholder: "Search tasks",
                      label: "Search tasks",
                    }),
                  ],
                },
              ),
          });
      },
    }),
    { attachTo: host },
  );
  mounted.push(wrapper);
  return { host, wrapper };
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("FitToolbarSearch in a browser", () => {
  it("collapses by measurement, opens on click, and closes with Escape", async () => {
    const { host } = mountToolbar(80);
    const search = host.querySelector<HTMLElement>("[data-slot=fit-toolbar-search]")!;
    await vi.waitFor(() => expect(search.hasAttribute("data-fit-collapse")).toBe(true));

    const before = host.querySelector<HTMLButtonElement>("[data-testid=before-search]")!;
    const trigger = host.querySelector<HTMLButtonElement>("[data-fit-search-button]")!;
    const input = host.querySelector<HTMLInputElement>("input[type=search]")!;
    const field = host.querySelector<HTMLElement>("[data-fit-search-field]")!;
    expect(trigger.getClientRects().length).toBeGreaterThan(0);
    expect(input.getClientRects().length).toBe(0);

    await userEvent.click(trigger);
    await vi.waitFor(() => expect(document.activeElement).toBe(input));
    expect(field.hasAttribute("data-open")).toBe(true);
    expect(input.getBoundingClientRect().width).toBeGreaterThan(0);
    expect(before.hasAttribute("inert")).toBe(true);
    expect(before.getAttribute("data-fit-search-covered")).not.toBeNull();

    await userEvent.type(input, "bug");
    expect(input.value).toBe("bug");
    const clear = field.querySelector<HTMLButtonElement>('button[aria-label="Clear search"]');
    expect(clear).not.toBeNull();
    await userEvent.click(clear!);
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);

    await userEvent.type(input, "bug");
    await userEvent.keyboard("{Escape}");
    expect(input.value).toBe("");
    expect(field.hasAttribute("data-open")).toBe(true);

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(field.hasAttribute("data-open")).toBe(false);
    expect(before.hasAttribute("inert")).toBe(false);
    expect(input.getClientRects().length).toBe(0);
  });

  it("restores and collapses the field again when the toolbar resizes", async () => {
    const { host } = mountToolbar(80);
    const search = host.querySelector<HTMLElement>("[data-slot=fit-toolbar-search]")!;
    await vi.waitFor(() => expect(search.hasAttribute("data-fit-collapse")).toBe(true));

    host.style.width = "520px";
    await vi.waitFor(() => expect(search.hasAttribute("data-fit-collapse")).toBe(false));
    const input = host.querySelector<HTMLInputElement>("input[type=search]")!;
    const trigger = host.querySelector<HTMLButtonElement>("[data-fit-search-button]")!;
    expect(input.getClientRects().length).toBeGreaterThan(0);
    expect(getComputedStyle(trigger).display).toBe("none");

    host.style.width = "80px";
    await vi.waitFor(() => expect(search.hasAttribute("data-fit-collapse")).toBe(true));
    expect(input.getClientRects().length).toBe(0);
    expect(trigger.getClientRects().length).toBeGreaterThan(0);
  });
});
