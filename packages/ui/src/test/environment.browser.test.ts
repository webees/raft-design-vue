import { mount, type VueWrapper } from "@vue/test-utils";
import { cdp, page, userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../styles.css";
import { Banner, BannerAction, BannerDescription, BannerTitle } from "../components/banner";
import Button from "../components/button/Button.vue";
import Tabs from "../components/tabs/Tabs.vue";
import TabsList from "../components/tabs/TabsList.vue";
import TabsTab from "../components/tabs/TabsTab.vue";
import ToastProvider from "../components/toast/ToastProvider.vue";
import { createToastManager, toastCommands } from "../components/toast/toast";
import { ThemeProvider } from "../lib/theme/theme-provider";
import { isChromium } from "./browser-engine";

const mounted: VueWrapper[] = [];

async function setForcedColors(active: boolean) {
  if (!isChromium) return;
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "forced-colors", value: active ? "active" : "none" }],
  });
}

afterEach(async () => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
  document.documentElement.style.removeProperty("zoom");
  delete document.documentElement.dataset.inputModality;
  await setForcedColors(false);
  await page.viewport(1280, 800);
});

describe("environment adaptations", () => {
  it("tracks logical overflow edges in a right-to-left horizontal scroller", async () => {
    const value = ref("one");
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            "div",
            { dir: "rtl", style: "width: 220px" },
            h(
              ThemeProvider,
              { dir: "rtl" },
              {
                default: () =>
                  h(
                    Tabs,
                    {
                      modelValue: value.value,
                      activationMode: "automatic",
                      "onUpdate:modelValue": (next: string | number) => {
                        value.value = String(next);
                      },
                    },
                    {
                      default: () => [
                        h(
                          TabsList,
                          { ariaLabel: "Sections" },
                          {
                            default: () =>
                              ["One", "Two", "Three", "Four", "Five"].map((label) =>
                                h(
                                  TabsTab,
                                  { value: label.toLowerCase() },
                                  { default: () => label },
                                ),
                              ),
                          },
                        ),
                        ...["one", "two", "three", "four", "five"].map((tab) =>
                          h("div", { role: "tabpanel", "data-value": tab }, `${tab} content`),
                        ),
                      ],
                    },
                  ),
              },
            ),
          );
      },
    });

    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    await nextTick();
    await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
    const list = wrapper.element.querySelector('[data-slot="tabs-list"]') as HTMLElement | null;
    expect(list).not.toBeNull();
    expect(list?.scrollWidth).toBeGreaterThan(list?.clientWidth ?? 0);
    expect(list?.dataset.overflow).toBe("end");

    if (list) {
      list.scrollLeft = -(list.scrollWidth - list.clientWidth);
      list.dispatchEvent(new Event("scroll"));
      await nextTick();
      expect(list.dataset.overflow).toBe("start");
    }
    expect(value.value).toBe("one");
  });

  it.skipIf(!isChromium)(
    "keeps a visible keyboard focus indicator in forced-colors mode",
    async () => {
      await setForcedColors(true);
      expect(matchMedia("(forced-colors: active)").matches).toBe(true);
      document.documentElement.dataset.inputModality = "keyboard";

      const wrapper = mount(Button, {
        attachTo: document.body,
        slots: { default: "Continue" },
      });
      mounted.push(wrapper);
      await nextTick();

      (document.activeElement as HTMLElement | null)?.blur();
      await userEvent.keyboard("{Tab}");
      const button = wrapper.element as HTMLButtonElement;
      expect(document.activeElement).toBe(button);

      const style = getComputedStyle(button);
      expect(style.outlineStyle).not.toBe("none");
      expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2);
      expect(style.outlineColor).not.toBe("transparent");
      expect(style.outlineColor).not.toMatch(/rgba\([^)]*,\s*0\)/);
    },
  );

  it("announces foreground notifications through a live region", async () => {
    const manager = createToastManager();
    const commands = toastCommands(manager);
    const wrapper = mount(ToastProvider, {
      attachTo: document.body,
      props: { toastManager: manager, timeout: 0, limit: 2 },
    });
    mounted.push(wrapper);

    commands.error("Could not save the workspace.");
    commands.info("The workspace was restored.");
    const announce = await vi.waitFor(() => {
      const region = document.querySelector<HTMLElement>(
        '[data-slot="toast-live-region"][aria-live="assertive"]',
      );
      expect(region?.textContent).toContain("Could not save the workspace.");
      return region;
    });
    expect(announce?.getAttribute("aria-live")).toBe("assertive");
    expect(announce?.getAttribute("aria-hidden")).toBeNull();
    const polite = document.querySelector<HTMLElement>(
      '[data-slot="toast-live-region"][aria-live="polite"]',
    );
    expect(polite?.textContent).toContain("The workspace was restored.");
    expect(polite?.getAttribute("aria-hidden")).toBeNull();
  });

  it("keeps long content contained at 200% zoom", async () => {
    await page.viewport(1280, 800);
    const longText =
      "这里是一段用于验证放大后布局的提示文本 这里是一段用于验证放大后布局的提示文本 这里是一段用于验证放大后布局的提示文本";
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            "div",
            { style: "width: 320px; zoom: 2; margin: 16px" },
            h(
              Banner,
              { status: "warning" },
              {
                default: () => [
                  h(BannerTitle, null, { default: () => longText }),
                  h(BannerDescription, null, {
                    default: () => `${longText} ${longText}`,
                  }),
                  h(BannerAction, null, {
                    default: () => h(Button, { size: "sm" }, { default: () => "Review" }),
                  }),
                ],
              },
            ),
          );
      },
    });

    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    await nextTick();
    await document.fonts.ready;

    const banner = wrapper.element.querySelector('[data-slot="banner"]') as HTMLElement | null;
    const description = wrapper.element.querySelector(
      '[data-slot="banner-description"]',
    ) as HTMLElement | null;
    const action = wrapper.element.querySelector("button") as HTMLElement | null;
    expect(banner).not.toBeNull();
    expect(description).not.toBeNull();
    expect(action).not.toBeNull();

    const bannerRect = banner?.getBoundingClientRect();
    const descriptionRect = description?.getBoundingClientRect();
    const actionRect = action?.getBoundingClientRect();
    expect(bannerRect).toBeDefined();
    expect(descriptionRect).toBeDefined();
    expect(actionRect).toBeDefined();
    expect(bannerRect?.right).toBeLessThanOrEqual(window.innerWidth);
    expect(descriptionRect?.height).toBeGreaterThan(48);
    expect(actionRect?.right).toBeLessThanOrEqual((bannerRect?.right ?? 0) + 1);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
  });
});
