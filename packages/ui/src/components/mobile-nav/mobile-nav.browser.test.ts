import { mount, type VueWrapper } from "@vue/test-utils";
import { cdp, userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

import "../../styles.css";
import { isChromium } from "../../test/browser-engine";
import MobileNavItem from "./MobileNavItem.vue";
import MobileNavRoot from "./MobileNavRoot.vue";
import { MobileNavLabel } from "./parts";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

function label(text: string) {
  return h(MobileNavLabel, {}, { default: () => text });
}

function mountBar() {
  const clicks = vi.fn();
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          "div",
          { style: "width:390px;height:520px;display:flex;align-items:flex-end" },
          h(
            MobileNavRoot,
            { "aria-label": "Primary" },
            {
              default: () => [
                h(
                  MobileNavItem,
                  { selected: true, "data-testid": "home" },
                  { default: () => [h("span", "H"), label("Home")] },
                ),
                h(MobileNavItem, {}, { default: () => [h("span", "A"), label("Activity")] }),
                h(MobileNavItem, {}, { default: () => [h("span", "T"), label("Tasks")] }),
                h(MobileNavItem, {}, { default: () => [h("span", "S"), label("Search")] }),
                h(
                  MobileNavItem,
                  {
                    onClick: clicks,
                    "data-testid": "long",
                  },
                  {
                    default: () => [h("span", "L"), label("Botiverse Research Laboratories")],
                  },
                ),
              ],
            },
          ),
        );
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  const host = wrapper.element as HTMLElement;
  const root = host.querySelector<HTMLElement>("[data-slot=mobile-nav-root]")!;
  const item = (id: string) => host.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
  return { wrapper, clicks, root, item };
}

async function touch(type: "touchStart" | "touchMove" | "touchEnd", x: number, y: number) {
  await cdp().send("Input.dispatchTouchEvent", {
    type,
    touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }],
  });
}

describe("MobileNav in a browser", () => {
  it("lays out five equal tabs and truncates a long label inside its column", async () => {
    const { root, item } = mountBar();
    await vi.waitFor(() => expect(root.getBoundingClientRect().width).toBe(390));
    const widths = ["home", "long"].map((id) => item(id).getBoundingClientRect().width);
    expect(widths[0]).toBeGreaterThan(70);
    expect(widths[1]).toBeCloseTo(widths[0]!, 0);
    expect(root.getBoundingClientRect().height).toBeGreaterThanOrEqual(52);

    const label = item("long").querySelector<HTMLElement>("[data-slot=mobile-nav-item-label]")!;
    expect(getComputedStyle(label).overflow).toBe("hidden");
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
  });

  it.skipIf(!isChromium)(
    "activates exactly once on a real touch and preserves selected ARIA state",
    async () => {
      const { clicks, item } = mountBar();
      const target = item("long");
      const box = target.getBoundingClientRect();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;

      await touch("touchStart", x, y);
      await touch("touchEnd", x, y);
      await new Promise((resolve) => setTimeout(resolve, 120));

      expect(clicks).toHaveBeenCalledTimes(1);
      expect(item("home").getAttribute("aria-pressed")).toBe("true");
      expect(item("home").getAttribute("data-selected")).toBe("true");
    },
  );

  it.skipIf(!isChromium)("cancels activation when a touch moves beyond the tap slop", async () => {
    const { clicks, item } = mountBar();
    const target = item("long");
    const box = target.getBoundingClientRect();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await touch("touchStart", x, y);
    for (let step = 1; step <= 4; step++) {
      await touch("touchMove", x + step * 6, y);
    }
    await touch("touchEnd", x + 24, y);
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(clicks).not.toHaveBeenCalled();
  });

  it("supports keyboard activation for non-native buttons and blocks disabled activation", async () => {
    const clicks = vi.fn();
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            MobileNavRoot,
            { "aria-label": "Actions" },
            {
              default: () => [
                h(
                  MobileNavItem,
                  {
                    nativeButton: false,
                    onClick: clicks,
                    "data-testid": "custom",
                  },
                  { default: () => label("Custom") },
                ),
                h(
                  MobileNavItem,
                  {
                    nativeButton: false,
                    disabled: true,
                    onClick: clicks,
                    "data-testid": "disabled",
                  },
                  { default: () => label("Disabled") },
                ),
              ],
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    const root = wrapper.element as HTMLElement;
    const custom = root.querySelector<HTMLElement>('[data-testid="custom"]')!;
    const disabled = root.querySelector<HTMLElement>('[data-testid="disabled"]')!;
    expect(custom.getAttribute("role")).toBe("button");
    expect(custom.tabIndex).toBe(0);
    expect(disabled.getAttribute("aria-disabled")).toBe("true");
    expect(disabled.tabIndex).toBe(-1);

    custom.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(clicks).toHaveBeenCalledTimes(2);

    disabled.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(clicks).toHaveBeenCalledTimes(2);
  });
});
