import { mount, type VueWrapper } from "@vue/test-utils";
import { page, userEvent } from "vitest/browser";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

import "../../styles.css";
import {
  AppRailFooter,
  AppRailHeader,
  AppRailItem,
  AppRailItemBadge,
  AppRailItemIcon,
  AppRailItemIndicator,
  AppRailItemLabel,
  AppRailNav,
  AppRailRoot,
} from ".";

const mounted: VueWrapper[] = [];

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

function mountRail(onClick = vi.fn()) {
  const Host = defineComponent({
    setup() {
      return () =>
        h("div", { style: "height:500px;display:flex" }, [
          h(
            AppRailRoot,
            { "data-testid": "rail" },
            {
              default: () => [
                h(AppRailHeader, { "data-testid": "header" }, () => "W"),
                h(
                  AppRailNav,
                  { "aria-label": "Workspace", "data-testid": "nav" },
                  {
                    default: () => [
                      h(
                        AppRailItem,
                        {
                          selected: true,
                          "aria-label": "Tasks",
                          "data-testid": "selected",
                          onClick,
                        },
                        {
                          default: () => [
                            h(AppRailItemIcon, () => h("svg", { width: 20, height: 20 })),
                            h(AppRailItemLabel, () => "Tasks"),
                            h(AppRailItemBadge, () => "3"),
                            h(AppRailItemIndicator, { "data-testid": "indicator" }),
                          ],
                        },
                      ),
                      h(
                        AppRailItem,
                        {
                          disabled: true,
                          "aria-label": "Settings",
                          "data-testid": "disabled",
                          onClick,
                        },
                        {
                          default: () => [
                            h(AppRailItemIcon, () => h("svg", { width: 20, height: 20 })),
                            h(AppRailItemLabel, () => "Settings"),
                          ],
                        },
                      ),
                    ],
                  },
                ),
                h(AppRailFooter, { "data-testid": "footer" }, () => "F"),
              ],
            },
          ),
        ]);
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  const rootElement = wrapper.element as HTMLElement;
  const query = <T extends HTMLElement = HTMLElement>(id: string) =>
    rootElement.querySelector<T>(`[data-testid="${id}"]`)!;
  return {
    root: query("rail"),
    header: query("header"),
    nav: query("nav"),
    footer: query("footer"),
    selected: query<HTMLButtonElement>("selected"),
    disabled: query<HTMLButtonElement>("disabled"),
    indicator: query("indicator"),
    onClick,
  };
}

describe("AppRail in a browser", () => {
  it("uses the desktop frozen rail geometry and aligns regions", async () => {
    const rail = mountRail();
    await vi.waitFor(() => expect(rail.root.getBoundingClientRect().width).toBeCloseTo(49, 0));
    expect(rail.selected.getBoundingClientRect().width).toBeCloseTo(36, 0);
    expect(rail.selected.getBoundingClientRect().height).toBeCloseTo(36, 0);
    expect(rail.header.getBoundingClientRect().width).toBeCloseTo(48, 0);
    expect(rail.nav.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      rail.header.getBoundingClientRect().bottom,
    );
    expect(rail.footer.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      rail.root.getBoundingClientRect().bottom,
    );
    expect(rail.footer.getBoundingClientRect().top).toBeGreaterThan(
      rail.root.getBoundingClientRect().top + 300,
    );
  });

  it("activates a selected native item once and suppresses the disabled item", async () => {
    const rail = mountRail();
    expect(rail.selected.getAttribute("aria-pressed")).toBe("true");
    expect(rail.selected.getAttribute("data-selected")).toBe("true");
    expect(rail.disabled.disabled).toBe(true);

    await userEvent.click(rail.selected);
    expect(rail.onClick).toHaveBeenCalledTimes(1);

    rail.disabled.click();
    expect(rail.onClick).toHaveBeenCalledTimes(1);
  });

  it("keeps the decorative indicator out of hit testing and exposes the label to assistive tech", () => {
    const rail = mountRail();
    const indicator = rail.indicator;
    expect(indicator.getAttribute("aria-hidden")).toBe("true");
    expect(getComputedStyle(indicator).pointerEvents).toBe("none");
    const itemRect = rail.selected.getBoundingClientRect();
    const indicatorRect = indicator.getBoundingClientRect();
    const x = indicatorRect.left + indicatorRect.width / 2;
    const y = indicatorRect.top + indicatorRect.height / 2;
    if (x >= itemRect.left && x <= itemRect.right && y >= itemRect.top && y <= itemRect.bottom) {
      expect(document.elementFromPoint(x, y)).not.toBe(indicator);
    }
    expect(rail.selected.querySelector("[data-slot=app-rail-item-label]")?.className).toContain(
      "sr-only",
    );
  });
});
