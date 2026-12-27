import { defineComponent, h } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import "../../styles.css";
import KbdShortcut from "./KbdShortcut.vue";

const wrappers: VueWrapper[] = [];

beforeAll(async () => {
  await document.fonts.ready;
});

afterEach(() => {
  while (wrappers.length) wrappers.pop()?.unmount();
  document.body.replaceChildren();
});

function renderShortcuts() {
  const host = document.createElement("div");
  host.className = "flex flex-col items-start gap-4 p-8";
  document.body.append(host);
  const wrapper = mount(
    defineComponent({
      name: "KbdShortcutBrowserHost",
      render: () =>
        h("div", { class: host.className }, [
          h(KbdShortcut, {
            "data-testid": "md",
            size: "md",
            platform: "mac",
            keys: ["mod", "shift", "enter"],
          }),
          h(KbdShortcut, {
            "data-testid": "sm",
            size: "sm",
            platform: "other",
            keys: ["mod", "k"],
          }),
          h(KbdShortcut, {
            "data-testid": "letter",
            size: "md",
            platform: "mac",
            keys: ["k"],
          }),
          h(KbdShortcut, {
            "data-testid": "icon",
            size: "md",
            platform: "mac",
            keys: ["up"],
          }),
          h(KbdShortcut, {
            "data-testid": "mixed",
            size: "md",
            platform: "mac",
            keys: ["mod", "alt", "m"],
          }),
        ]),
    }),
    { attachTo: host },
  );
  wrappers.push(wrapper);
  return host;
}

const caps = (host: HTMLElement, testId: string) => [
  ...host.querySelectorAll<HTMLElement>(`[data-testid=${testId}] [data-slot=kbd]`),
];

describe("KbdShortcut layout in Chromium", () => {
  it("uses 24px md caps and 16px sm caps under real layout", () => {
    const host = renderShortcuts();
    for (const cap of caps(host, "md")) expect(cap.getBoundingClientRect().height).toBe(24);
    for (const cap of caps(host, "sm")) expect(cap.getBoundingClientRect().height).toBe(16);
  });

  it("draws single text and icon keys as squares", () => {
    const host = renderShortcuts();
    for (const id of ["letter", "icon"]) {
      const [cap] = caps(host, id);
      expect(cap!.getBoundingClientRect().width).toBe(cap!.getBoundingClientRect().height);
    }
  });

  it("trims text to cap height and centres it with icons within 1px", () => {
    const host = renderShortcuts();
    const mixed = host.querySelector<HTMLElement>("[data-testid=mixed]")!;
    const text = mixed.querySelector<HTMLElement>("[data-slot=kbd-text]")!;
    const icon = mixed.querySelector<HTMLElement>("[data-slot=kbd-icon]")!;
    const style = getComputedStyle(text);
    const canvas = document.createElement("canvas").getContext("2d")!;
    canvas.font = `${style.fontSize} ${style.fontFamily}`;
    const capHeight = canvas.measureText("H").actualBoundingBoxAscent;
    const textBox = text.getBoundingClientRect();
    const iconBox = icon.getBoundingClientRect();

    expect(Math.abs(textBox.height - capHeight)).toBeLessThanOrEqual(1);
    expect(
      Math.abs(textBox.top + textBox.height / 2 - (iconBox.top + iconBox.height / 2)),
    ).toBeLessThanOrEqual(1);
  });
});
