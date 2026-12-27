import { mount, type VueWrapper } from "@vue/test-utils";
import { cdp, page, userEvent } from "vitest/browser";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";

import "../../styles.css";
import { isChromium, tabKey } from "../../test/browser-engine";
import { ButtonSplit, ButtonSplitMain, ButtonSplitMenu } from ".";

const mounted: VueWrapper[] = [];

afterEach(async () => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
  if (isChromium) {
    await cdp().send("Emulation.setEmulatedMedia", { features: [] });
    await cdp().send("Emulation.setTouchEmulationEnabled", {
      enabled: false,
      maxTouchPoints: 1,
    });
  }
  await page.viewport(1280, 800);
});

function mountSplit(variant: "primary" | "default", size: "md" | "lg" = "md") {
  const Host = defineComponent({
    setup() {
      return () =>
        h("div", { style: "display:flex;gap:32px;padding:32px" }, [
          h("button", { type: "button" }, "Before"),
          h(
            ButtonSplit,
            { "aria-label": "New agent" },
            {
              default: () => [
                h(ButtonSplitMain, { variant, size }, { default: () => "Create agent" }),
                h(ButtonSplitMenu, {
                  variant,
                  size,
                  "aria-label": "More ways to create an agent",
                }),
              ],
            },
          ),
        ]);
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  return {
    wrapper,
    group: wrapper.get('[data-slot="button-split"]'),
    main: wrapper.get('[data-split-part="main"]'),
    menu: wrapper.get('[data-split-part="menu"]'),
  };
}

const overlay = (element: Element) => getComputedStyle(element).backgroundImage;

async function settled(read: () => string) {
  let previous = "";
  let next = read();
  for (let attempt = 0; attempt < 40 && next !== previous; attempt += 1) {
    previous = next;
    await new Promise((resolve) => setTimeout(resolve, 50));
    next = read();
  }
  return next;
}

describe("ButtonSplit in a real browser", () => {
  for (const variant of ["primary", "default"] as const) {
    it(`${variant}: the two parts touch and form one rounded shape`, () => {
      const { main, menu } = mountSplit(variant);
      const mainBox = main.element.getBoundingClientRect();
      const menuBox = menu.element.getBoundingClientRect();
      const mainStyle = getComputedStyle(main.element);
      const menuStyle = getComputedStyle(menu.element);
      const radius = Number.parseFloat(mainStyle.borderTopLeftRadius);

      expect(menuBox.left).toBeCloseTo(mainBox.right, 1);
      expect(menuBox.top).toBe(mainBox.top);
      expect(menuBox.height).toBe(mainBox.height);
      expect(menuBox.width).toBe(28);
      expect(menuBox.width).toBeLessThan(mainBox.height);
      expect(radius).toBeGreaterThan(0);
      expect(Number.parseFloat(mainStyle.borderBottomLeftRadius)).toBe(radius);
      expect(mainStyle.borderTopRightRadius).toBe("0px");
      expect(mainStyle.borderBottomRightRadius).toBe("0px");
      expect(menuStyle.borderTopLeftRadius).toBe("0px");
      expect(menuStyle.borderBottomLeftRadius).toBe("0px");
      expect(Number.parseFloat(menuStyle.borderTopRightRadius)).toBe(radius);
      expect(Number.parseFloat(menuStyle.borderBottomRightRadius)).toBe(radius);
    });

    it(`${variant}: the menu part carries the single divider`, () => {
      const { main, menu } = mountSplit(variant);
      const mainStyle = getComputedStyle(main.element);
      const menuStyle = getComputedStyle(menu.element);

      expect(mainStyle.borderRightWidth).toBe("0px");
      expect(menuStyle.borderLeftWidth).toBe(menuStyle.borderRightWidth);
      expect(Number.parseFloat(menuStyle.borderLeftWidth)).toBeGreaterThan(0);
      expect(menuStyle.borderLeftColor).toBe(mainStyle.borderTopColor);
      expect(menuStyle.borderLeftColor).not.toBe(menuStyle.backgroundColor);
    });
  }

  it("applies the hover tier to the pointed part without changing its neighbour", async () => {
    const { main, menu } = mountSplit("primary");
    const restMain = overlay(main.element);
    const restMenu = overlay(menu.element);

    await userEvent.hover(main.element);
    expect(await settled(() => overlay(main.element))).not.toBe(restMain);
    expect(overlay(menu.element)).toBe(restMenu);

    await userEvent.hover(menu.element);
    expect(await settled(() => overlay(menu.element))).not.toBe(restMenu);
    expect(overlay(main.element)).toBe(restMain);
  });

  it("tabs from the preceding button into the main part, then the menu part", async () => {
    const { wrapper, main, menu } = mountSplit("primary");
    wrapper.get("button").element.focus();

    await userEvent.keyboard(tabKey);
    expect(document.activeElement).toBe(main.element);
    await userEvent.keyboard(tabKey);
    expect(document.activeElement).toBe(menu.element);
  });

  it.skipIf(!isChromium)(
    "on touch, an lg split keeps both parts tall enough and a 36px menu target",
    async () => {
      await cdp().send("Emulation.setEmulatedMedia", {
        features: [{ name: "pointer", value: "coarse" }],
      });
      await cdp().send("Emulation.setTouchEmulationEnabled", {
        enabled: true,
        maxTouchPoints: 1,
      });
      await page.viewport(414, 896);
      const { main, menu } = mountSplit("primary", "lg");
      const mainBox = main.element.getBoundingClientRect();
      const menuBox = menu.element.getBoundingClientRect();

      expect(mainBox.height).toBe(44);
      expect(menuBox.height).toBe(mainBox.height);
      expect(menuBox.width).toBe(36);
    },
  );
});
