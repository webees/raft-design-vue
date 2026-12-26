import { mount, type VueWrapper } from "@vue/test-utils";
import { cdp } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import { isChromium } from "../../test/browser-engine";
import ComboboxTagFilter from "./ComboboxTagFilter.vue";

const mounted: VueWrapper[] = [];
const same = (value: string) => value;

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe.skipIf(!isChromium)("ComboboxTagFilter touch opening in a browser", () => {
  it("opens the searchable list without moving focus from the trigger", async () => {
    const wrapper = mount(ComboboxTagFilter, {
      attachTo: document.body,
      props: {
        name: "Assignee",
        items: ["Kirby", "Tenny"],
        value: [],
        onValueChange: vi.fn(),
        labelOf: same,
        valueLabel: (labels: readonly string[]) => `Assignee: ${labels.join(", ")}`,
        clearFilterLabel: "Clear Assignee",
        clearLabel: "Clear",
        removeLabel: (label: string) => `Remove ${label}`,
        search: { label: "Search people", placeholder: "Search" },
      },
    });
    mounted.push(wrapper);

    const trigger = document.body.querySelector<HTMLElement>('[role="combobox"]')!;
    const box = trigger.getBoundingClientRect();
    const session = cdp();
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

    await vi.waitFor(() => {
      expect(document.body.querySelector('[role="listbox"]')).not.toBeNull();
    });
    const search = document.body.querySelector<HTMLInputElement>(
      'input[aria-label="Search people"]',
    );
    expect(search).not.toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(document.activeElement).not.toBe(search);
  });
});
