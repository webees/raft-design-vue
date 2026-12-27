import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { cdp, page, userEvent } from "vitest/browser";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import { isChromium } from "../../test/browser-engine";
import FilterMenu from "./FilterMenu.vue";
import FilterMenuButton from "./FilterMenuButton.vue";
import FilterMenuChips from "./FilterMenuChips.vue";
import type { FilterField, FilterMenuMessages, FilterMenuValue } from "./filter-menu";

const FIELDS: FilterField[] = [
  {
    key: "status",
    label: "Status",
    options: ["Todo", "In progress", "Done"].map((label) => ({
      value: label.toLocaleLowerCase(),
      label,
    })),
  },
  {
    key: "assignee",
    label: "Assignee",
    search: { label: "Search people", placeholder: "Search", emptyLabel: "No one found" },
    options: ["Kirby", "Tenny", "Lagoon", "Scout"].map((label) => ({
      value: label.toLocaleLowerCase(),
      label,
    })),
  },
];

const MESSAGES: FilterMenuMessages = {
  button: "Filter",
  buttonApplied: (count) => `Filter, ${count} applied`,
  search: { label: "Search filters", placeholder: "Filter…" },
  noMatch: (query) => `No filter matches "${query}"`,
  match: (field, option) => `${field}: ${option}`,
  chosen: (count) => (count > 0 ? `${count} chosen, opens values` : "opens values"),
  chip: (field, options) => `${field}: ${options.join(", ")}`,
  removeChip: (field) => `Clear ${field}`,
  clearAll: "Clear all",
  chips: "Applied filters",
  back: "Back",
  done: "Done",
};

const mounted: VueWrapper[] = [];
const changes: FilterMenuValue[] = [];

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(async () => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
  changes.length = 0;
  if (isChromium) {
    await cdp().send("Emulation.setTouchEmulationEnabled", {
      enabled: false,
      maxTouchPoints: 1,
    });
  }
  await page.viewport(1280, 800);
});

function mountMenu(
  options: {
    fields?: FilterField[];
    initial?: FilterMenuValue;
    width?: number;
    dir?: "ltr" | "rtl";
    offsetLeft?: number;
    controlledOpen?: boolean;
    initialOpen?: boolean;
  } = {},
) {
  const value = ref<FilterMenuValue>(options.initial ?? {});
  const buttonOpen = ref(options.initialOpen ?? false);
  const buttonChanges: boolean[] = [];
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          "div",
          {
            dir: options.dir,
            style: {
              marginLeft: `${options.offsetLeft ?? 0}px`,
              width: `${options.width ?? 600}px`,
            },
          },
          [
            h(
              FilterMenu,
              {
                fields: options.fields ?? FIELDS,
                messages: MESSAGES,
                value: value.value,
                onValueChange: (next: FilterMenuValue) => {
                  value.value = next;
                  changes.push(next);
                },
              },
              {
                default: () => [
                  h(FilterMenuButton, {
                    "data-testid": "button",
                    open: options.controlledOpen ? buttonOpen.value : undefined,
                    onOpenChange: (next: boolean) => {
                      if (options.controlledOpen) buttonOpen.value = next;
                      buttonChanges.push(next);
                    },
                  }),
                  h(FilterMenuChips, { "data-testid": "chips" }),
                ],
              },
            ),
          ],
        );
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  return { wrapper, buttonOpen, buttonChanges };
}

const button = () =>
  document.body.querySelector<HTMLButtonElement>('[data-slot="filter-menu-button"]')!;
const search = (label = "Search filters") =>
  document.body.querySelector<HTMLInputElement>(`[role="combobox"][aria-label="${label}"]`);
const listbox = (label: string) =>
  [...document.body.querySelectorAll<HTMLElement>('[role="listbox"]')].find(
    (element) => element.getAttribute("aria-label") === label,
  );

async function openMenu() {
  await userEvent.click(button());
  await vi.waitFor(() => expect(search()).not.toBeNull());
}

async function tap(target: Element) {
  await Promise.all(
    document
      .getAnimations()
      .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
      .map((animation) => animation.finished.catch(() => undefined)),
  );
  let box = target.getBoundingClientRect();
  for (let attempt = 0; attempt < 20; attempt++) {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
    const next = target.getBoundingClientRect();
    if (
      Math.abs(next.x - box.x) < 0.5 &&
      Math.abs(next.y - box.y) < 0.5 &&
      Math.abs(next.width - box.width) < 0.5 &&
      Math.abs(next.height - box.height) < 0.5
    ) {
      box = next;
      break;
    }
    box = next;
  }
  const session = cdp();
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function enablePhone() {
  await cdp().send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 5,
  });
  await page.viewport(390, 844);
  await vi.waitFor(() =>
    expect(window.matchMedia("(width < 48rem) and (pointer: coarse)").matches).toBe(true),
  );
}

describe("FilterMenu interactions in a browser", () => {
  it("opens values beside the active row with a long list contained in its popup", async () => {
    const many: FilterField = {
      key: "channel",
      label: "Channel",
      options: Array.from({ length: 60 }, (_, index) => ({
        value: `channel-${index}`,
        label: `#channel-${index}`,
      })),
    };
    mountMenu({ fields: [...FIELDS, many] });
    await openMenu();
    expect(document.querySelector('[data-slot="popover-arrow"]')).toBeNull();

    const row = document.body.querySelector<HTMLElement>('[data-slot="filter-menu-field"]')!;
    await userEvent.click(row);
    const values = await vi.waitFor(() => {
      const element = listbox("Status");
      expect(element).toBeTruthy();
      return element!;
    });
    const valuesPopup = values.closest<HTMLElement>('[data-slot="filter-menu-values-popup"]')!;
    const fieldsPopup = row.closest<HTMLElement>('[data-slot="filter-menu-popup"]')!;
    const firstPopupBox = fieldsPopup.getBoundingClientRect();
    const valuesPopupBox = valuesPopup.getBoundingClientRect();
    expect(Math.round(valuesPopupBox.left - row.getBoundingClientRect().right)).toBe(4);
    expect(Math.round(valuesPopupBox.left)).toBe(Math.round(firstPopupBox.right));
    expect(
      Math.abs(
        values.querySelector("[role=option]")!.getBoundingClientRect().top -
          row.getBoundingClientRect().top,
      ),
    ).toBeLessThanOrEqual(1);
    expect(page.viewport).toBeTruthy();

    await userEvent.keyboard("{Escape}");
    await userEvent.click(
      document.body.querySelectorAll<HTMLElement>('[data-slot="filter-menu-field"]')[2]!,
    );
    const channel = await vi.waitFor(() => {
      const element = listbox("Channel");
      expect(element).toBeTruthy();
      return element!;
    });
    const channelPopup = channel.closest<HTMLElement>('[data-slot="filter-menu-values-popup"]')!;
    await vi.waitFor(() =>
      expect(channel.scrollHeight).toBeGreaterThan(channel.clientHeight + 100),
    );
    expect(channelPopup.getBoundingClientRect().bottom).toBeLessThanOrEqual(800);
    expect(getComputedStyle(channel).scrollbarWidth).toBe("none");
  });

  it("respects a controlled open state from mount and restores trigger focus", async () => {
    const { buttonChanges } = mountMenu({ controlledOpen: true, initialOpen: true });
    await vi.waitFor(() => expect(search()).not.toBeNull());
    await vi.waitFor(() => expect(document.activeElement).toBe(search()));
    expect(button().getAttribute("aria-expanded")).toBe("true");
    expect(buttonChanges).toEqual([]);

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() =>
      expect(document.querySelector('[data-slot="filter-menu-popup"]')).toBeNull(),
    );
    expect(buttonChanges).toEqual([false]);
    await vi.waitFor(() => expect(document.activeElement).toBe(button()));
  });

  it("keeps controlled multi-value state current across keyboard and cross-field search", async () => {
    mountMenu();
    await openMenu();
    expect(document.activeElement).toBe(search());
    expect(button().getAttribute("aria-expanded")).toBe("true");

    await userEvent.keyboard("{ArrowRight}");
    const status = await vi.waitFor(() => {
      const element = listbox("Status");
      expect(element).toBeTruthy();
      return element!;
    });
    await vi.waitFor(() => expect(document.activeElement).toBe(status));
    await userEvent.keyboard("{Enter}{ArrowDown}{Enter}{ArrowLeft}");

    await vi.waitFor(() => expect(changes.at(-1)).toEqual({ status: ["todo", "in progress"] }));
    await vi.waitFor(() => expect(document.activeElement).toBe(search()));
    expect(document.body.textContent).toContain("Status: Todo, In progress");

    await userEvent.keyboard("done");
    const match = await vi.waitFor(() => {
      const option = document.body.querySelector<HTMLElement>('[data-slot="filter-menu-option"]');
      expect(option?.textContent).toContain("Status: Done");
      return option!;
    });
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() =>
      expect(changes.at(-1)).toEqual({ status: ["todo", "in progress", "done"] }),
    );
    expect(match.getAttribute("aria-selected")).toBe("true");

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() =>
      expect(document.querySelector('[data-slot="filter-menu-popup"]')).toBeNull(),
    );
    await vi.waitFor(() => expect(document.activeElement).toBe(button()));
  });

  it("delays hover switching and keeps focus out of a hover-opened value pane", async () => {
    mountMenu();
    await openMenu();
    const rows = [
      ...document.body.querySelectorAll<HTMLElement>('[data-slot="filter-menu-field"]'),
    ];

    rows[0]!.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }),
    );
    expect(listbox("Status")).toBeUndefined();
    await vi.waitFor(() => expect(listbox("Status")).toBeTruthy(), { timeout: 1_000 });
    expect(document.activeElement).toBe(search());

    await userEvent.hover(rows[1]!);
    await vi.waitFor(() => expect(listbox("Assignee")).toBeTruthy(), { timeout: 1_000 });
    expect(document.activeElement).toBe(search());

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(listbox("Assignee")).toBeUndefined());
    expect(document.querySelector('[data-slot="filter-menu-popup"]')).toBeTruthy();
    expect(document.activeElement).toBe(search());
  });

  it("omits arrows on chip popovers, keeps focus through toggles, and cleans chips", async () => {
    mountMenu({ initial: { status: ["todo", "done"], assignee: ["kirby"] } });
    const triggers = () => [
      ...document.body.querySelectorAll<HTMLElement>('[data-slot="filter-chip-trigger"]'),
    ];
    await vi.waitFor(() => expect(triggers()).toHaveLength(2));

    await userEvent.click(triggers()[0]!);
    const status = await vi.waitFor(() => {
      const element = listbox("Status");
      expect(element).toBeTruthy();
      return element!;
    });
    expect(
      status
        .closest<HTMLElement>('[data-slot="filter-menu-chip-popup"]')
        ?.querySelector('[data-slot="popover-arrow"]'),
    ).toBeNull();
    await vi.waitFor(() => expect(document.activeElement).toBe(status));

    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() =>
      expect(changes.at(-1)).toEqual({ status: ["done"], assignee: ["kirby"] }),
    );
    expect(document.activeElement).toBe(status);
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() =>
      expect(document.querySelector('[data-slot="filter-menu-chip-popup"]')).toBeNull(),
    );
    await vi.waitFor(() => expect(document.activeElement).toBe(triggers()[0]));

    await userEvent.click(document.body.querySelector<HTMLElement>('[aria-label="Clear Status"]')!);
    await vi.waitFor(() => expect(triggers()).toHaveLength(1));
    await vi.waitFor(() => expect(document.activeElement).toBe(triggers()[0]));

    await userEvent.click(
      [...document.body.querySelectorAll<HTMLButtonElement>("button")].find(
        (element) => element.textContent?.trim() === "Clear all",
      )!,
    );
    await vi.waitFor(() => expect(triggers()).toHaveLength(0));
    await vi.waitFor(() => expect(document.activeElement).toBe(button()));
  });

  it("keeps an emptied chip while its popover is open, then removes it and moves focus", async () => {
    mountMenu({ initial: { status: ["todo"], assignee: ["kirby"] } });
    const triggers = () => [
      ...document.body.querySelectorAll<HTMLElement>('[data-slot="filter-chip-trigger"]'),
    ];
    await vi.waitFor(() => expect(triggers()).toHaveLength(2));
    await userEvent.click(triggers()[0]!);
    const status = await vi.waitFor(() => {
      const element = listbox("Status");
      expect(element).toBeTruthy();
      return element!;
    });
    await vi.waitFor(() => expect(document.activeElement).toBe(status));

    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(changes.at(-1)).toEqual({ status: [], assignee: ["kirby"] }));
    expect(triggers()).toHaveLength(2);
    expect(triggers()[0]?.textContent).toContain("Status");

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(triggers()).toHaveLength(1));
    await vi.waitFor(() => expect(document.activeElement).toBe(triggers()[0]));
  });

  it("searches non-Latin labels across fields and applies the active match", async () => {
    const fields: FilterField[] = [
      {
        key: "state",
        label: "状态",
        options: [
          { value: "todo", label: "待办" },
          { value: "done", label: "完成" },
        ],
      },
      {
        key: "owner",
        label: "负责人",
        options: [
          { value: "amy", label: "Ámy" },
          { value: "zhang", label: "张三" },
        ],
      },
    ];
    mountMenu({ fields });
    await openMenu();
    await userEvent.fill(search()!, "张");
    await vi.waitFor(() =>
      expect(
        document.body.querySelector('[data-slot="filter-menu-option"]')?.textContent,
      ).toContain("负责人: 张三"),
    );
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(changes.at(-1)).toEqual({ owner: ["zhang"] }));
  });

  it("scrolls overflowing chips without pushing Clear all outside its row", async () => {
    const fields: FilterField[] = Array.from({ length: 8 }, (_, index) => ({
      key: `field-${index}`,
      label: `Field ${index}`,
      options: [{ value: "value", label: `Value ${index}` }],
    }));
    const initial = Object.fromEntries(fields.map((field) => [field.key, ["value"]]));
    mountMenu({ fields, initial, width: 400 });
    const row = document.body.querySelector<HTMLElement>('[data-slot="filter-menu-chips"]')!;
    const clearAll = await vi.waitFor(() => {
      const element = [...row.querySelectorAll<HTMLButtonElement>("button")].find(
        (candidate) => candidate.textContent?.trim() === "Clear all",
      );
      expect(element).toBeTruthy();
      return element!;
    });
    const strip = row.querySelector<HTMLElement>('[data-slot="filter-chip-row-strip"]')!;
    const rowBox = row.getBoundingClientRect();
    const clearBox = clearAll.getBoundingClientRect();
    expect(strip.scrollWidth).toBeGreaterThan(strip.clientWidth);
    expect(clearBox.left).toBeGreaterThanOrEqual(strip.getBoundingClientRect().right);
    expect(clearBox.right).toBeLessThanOrEqual(rowBox.right + 0.5);
    expect(row.querySelectorAll('[data-slot="filter-menu-chip"]')).toHaveLength(8);

    await userEvent.click(clearAll);
    await vi.waitFor(() =>
      expect(document.querySelector('[data-slot="filter-menu-chips"]')).toBeNull(),
    );
  });

  it.skipIf(!isChromium)(
    "opens a real phone sheet and restores trigger focus after Done",
    async () => {
      await enablePhone();
      mountMenu();
      await tap(button());
      const dialog = await vi.waitFor(() => {
        const element = document.querySelector<HTMLElement>('[role="dialog"]');
        expect(element).toBeTruthy();
        return element!;
      });
      expect(button().getAttribute("aria-haspopup")).toBe("dialog");

      const statusRow = await vi.waitFor(() => {
        const element = dialog.querySelector<HTMLElement>('[data-slot="filter-menu-sheet-field"]');
        expect(element).toBeTruthy();
        return element!;
      });
      await tap(statusRow);
      const todo = await vi.waitFor(() => {
        const element = dialog.querySelector<HTMLElement>('[data-slot="filter-menu-option"]');
        expect(element?.textContent).toContain("Todo");
        return element!;
      });
      await tap(todo);
      await vi.waitFor(() => expect(changes.at(-1)).toEqual({ status: ["todo"] }));
      await tap(
        [...dialog.querySelectorAll<HTMLButtonElement>("button")].find(
          (element) => element.textContent?.trim() === "Done",
        )!,
      );
      await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
      await vi.waitFor(() => expect(document.activeElement).toBe(button()));
      await flushPromises();
      await nextTick();
    },
  );

  it.skipIf(!isChromium)(
    "opens a chip value page directly on phone and returns focus to that chip",
    async () => {
      await enablePhone();
      mountMenu({ initial: { status: ["todo"] } });
      const trigger = await vi.waitFor(() => {
        const element = document.body.querySelector<HTMLElement>(
          '[data-slot="filter-chip-trigger"]',
        );
        expect(element).toBeTruthy();
        return element!;
      });
      await tap(trigger);
      const dialog = await vi.waitFor(() => {
        const element = document.querySelector<HTMLElement>('[role="dialog"]');
        expect(element).toBeTruthy();
        return element!;
      });
      expect(dialog.querySelector('[aria-label="Back"]')).toBeNull();
      const option = await vi.waitFor(() => {
        const element = [
          ...dialog.querySelectorAll<HTMLElement>('[data-slot="filter-menu-option"]'),
        ].find((candidate) => candidate.textContent?.includes("In progress"));
        expect(element).toBeTruthy();
        return element!;
      });
      await tap(option);
      await vi.waitFor(() => expect(changes.at(-1)).toEqual({ status: ["todo", "in progress"] }));
      await tap(
        [...dialog.querySelectorAll<HTMLButtonElement>("button")].find(
          (element) => element.textContent?.trim() === "Done",
        )!,
      );
      await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    },
  );

  it("mirrors the value pane in RTL", async () => {
    mountMenu({ dir: "rtl", offsetLeft: 600 });
    await openMenu();
    const row = document.body.querySelector<HTMLElement>('[data-slot="filter-menu-field"]')!;
    await userEvent.click(row);
    const status = await vi.waitFor(() => {
      const element = listbox("Status");
      expect(element).toBeTruthy();
      return element!;
    });
    const popup = status.closest<HTMLElement>('[data-slot="filter-menu-values-popup"]')!;
    expect(Math.round(row.getBoundingClientRect().left - popup.getBoundingClientRect().right)).toBe(
      4,
    );
  });

  it("keeps both panes inside a narrow viewport", async () => {
    await page.viewport(520, 800);
    mountMenu({ width: 520 });
    await openMenu();
    const row = document.body.querySelector<HTMLElement>('[data-slot="filter-menu-field"]')!;
    await userEvent.click(row);
    const status = await vi.waitFor(() => {
      const element = listbox("Status");
      expect(element).toBeTruthy();
      return element!;
    });
    const valuesPopup = status.closest<HTMLElement>('[data-slot="filter-menu-values-popup"]')!;
    const fieldsPopup = row.closest<HTMLElement>('[data-slot="filter-menu-popup"]')!;
    for (const popup of [fieldsPopup, valuesPopup]) {
      await vi.waitFor(() => {
        const box = popup.getBoundingClientRect();
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(520);
        expect(box.bottom).toBeLessThanOrEqual(800);
      });
    }
  });
});
