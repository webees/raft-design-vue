import { mount, type VueWrapper } from "@vue/test-utils";
import { cdp, page } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import { isChromium } from "../../test/browser-engine";
import ToastProvider from "./ToastProvider.vue";
import { createToastManager, toastCommands } from "./toast";

const mounted: VueWrapper[] = [];
let currentCommands: ReturnType<typeof toastCommands> | null = null;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function mountProvider(placement: "bottom-center" | "top-center" = "bottom-center") {
  const manager = createToastManager();
  currentCommands = toastCommands(manager);
  const wrapper = mount(ToastProvider, {
    attachTo: document.body,
    props: {
      toastManager: manager,
      timeout: 0,
      viewportPlacement: placement,
    },
  });
  mounted.push(wrapper);
  return currentCommands;
}

async function settled(title: string) {
  let root: HTMLElement | null = null;
  await vi.waitFor(() => {
    root = [...document.querySelectorAll<HTMLElement>("[data-slot=toast]")].find((element) =>
      element.textContent?.includes(title),
    )!;
    expect(root).toBeTruthy();
    expect(root!.hasAttribute("data-starting-style")).toBe(false);
  });
  return root!;
}

async function touch(type: "touchStart" | "touchMove" | "touchEnd", x: number, y: number) {
  await cdp().send("Input.dispatchTouchEvent", {
    type,
    touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }],
  });
}

async function swipe(root: HTMLElement, dy: number) {
  const box = root.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  await touch("touchStart", x, y);
  for (let step = 1; step <= 8; step += 1) {
    await touch("touchMove", x, y + (dy * step) / 8);
    await wait(16);
  }
  await touch("touchEnd", x, y + dy);
}

afterEach(async () => {
  currentCommands?.dismiss();
  currentCommands = null;
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.replaceChildren();
  document.documentElement.style.removeProperty("--toast-viewport-bottom");
  document.documentElement.style.removeProperty("--toast-viewport-top");
  if (isChromium) {
    await cdp().send("Emulation.setTouchEmulationEnabled", {
      enabled: false,
      maxTouchPoints: 1,
    });
  }
  await page.viewport(1280, 800);
});

describe("Toast in a browser", () => {
  it("places a bottom-center toast 16px above the window and viewport offset", async () => {
    await page.viewport(1280, 800);
    const commands = mountProvider();
    commands.success("Channel settings saved.");
    const root = await settled("Channel settings saved.");
    await vi.waitFor(() =>
      expect(window.innerHeight - root.getBoundingClientRect().bottom).toBeCloseTo(16, 0),
    );
    const box = root.getBoundingClientRect();
    expect(Math.abs(box.left + box.width / 2 - window.innerWidth / 2)).toBeLessThanOrEqual(0.5);

    document.documentElement.style.setProperty("--toast-viewport-bottom", "72px");
    await vi.waitFor(() =>
      expect(window.innerHeight - root.getBoundingClientRect().bottom).toBeCloseTo(88, 0),
    );
  });

  it("places a top-center toast under the configured header offset", async () => {
    await page.viewport(1280, 800);
    document.documentElement.style.setProperty("--toast-viewport-top", "56px");
    const commands = mountProvider("top-center");
    commands.success("Channel settings saved.");
    const root = await settled("Channel settings saved.");
    await vi.waitFor(() => expect(root.getBoundingClientRect().top).toBeCloseTo(72, 0));
  });

  it("replaces the previous toast and does not restore it when the replacement closes", async () => {
    const commands = mountProvider();
    commands.success("Channel settings saved.");
    await settled("Channel settings saved.");
    const secondId = commands.info("Wug no longer follows this thread.");
    await settled("Wug no longer follows this thread.");
    await vi.waitFor(() => {
      expect(document.querySelector("[data-slot=toast]")?.textContent).not.toContain(
        "Channel settings saved.",
      );
    });

    commands.dismiss(secondId);
    await vi.waitFor(() => expect(document.querySelector("[data-slot=toast]")).toBeNull());
    expect(document.body.textContent).not.toContain("Channel settings saved.");
  });

  it("does not show Dismiss by default, even when an action is present", async () => {
    const commands = mountProvider();
    commands.success("Moved to #design.", { action: { label: "View" } });
    const root = await settled("Moved to #design.");
    expect(root.querySelector("[data-slot=toast-action]")).not.toBeNull();
    expect(root.querySelector("[data-slot=toast-close]")).toBeNull();
  });

  it.skipIf(!isChromium)(
    "keeps an upward phone swipe at the bottom and closes on a downward swipe",
    async () => {
      await page.viewport(390, 844);
      await cdp().send("Emulation.setTouchEmulationEnabled", {
        enabled: true,
        maxTouchPoints: 1,
      });
      const commands = mountProvider();
      commands.success("Channel settings saved.");
      const root = await settled("Channel settings saved.");

      await swipe(root, -60);
      await wait(400);
      expect(document.body.textContent).toContain("Channel settings saved.");

      await swipe(root, 60);
      await vi.waitFor(() =>
        expect(document.body.textContent).not.toContain("Channel settings saved."),
      );
    },
  );
});
