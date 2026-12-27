import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import FilterMenu from "./FilterMenu.vue";
import FilterMenuButton from "./FilterMenuButton.vue";
import FilterMenuChips from "./FilterMenuChips.vue";
import type { FilterField, FilterMenuMessages, FilterMenuValue } from "./filter-menu";

const FIELDS: FilterField[] = [
  {
    key: "status",
    label: "Status",
    options: [
      { value: "progress", label: "In progress" },
      { value: "done", label: "Done" },
    ],
  },
  {
    key: "assignee",
    label: "Assignee",
    search: { label: "Search people", placeholder: "Search people", emptyLabel: "No people found" },
    options: [
      { value: "kirby", label: "Kirby", searchText: "Kirby @kirby" },
      { value: "tenny", label: "Tenny", searchText: "Tenny @tenny" },
    ],
  },
];

const MESSAGES: FilterMenuMessages = {
  button: "Filter",
  buttonApplied: (count) => `Filter, ${count} applied`,
  search: { label: "Filter", placeholder: "Filter…" },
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

const Host = defineComponent({
  props: {
    fields: { type: Array as () => FilterField[], default: () => FIELDS },
    value: { type: Object as () => FilterMenuValue, default: () => ({}) },
    messages: { type: Object as () => FilterMenuMessages, default: () => MESSAGES },
  },
  emits: ["change"],
  setup(props, { emit }) {
    const value = ref<FilterMenuValue>(props.value);
    const onChange = (next: FilterMenuValue) => {
      value.value = next;
      emit("change", next);
    };
    return () =>
      h(
        FilterMenu,
        {
          fields: props.fields,
          value: value.value,
          messages: props.messages,
          onValueChange: onChange,
        },
        {
          default: () => [
            h(FilterMenuButton, { "data-testid": "button" }),
            h(FilterMenuChips, { "data-testid": "chips" }),
          ],
        },
      );
  },
});

const mounted: { unmount: () => void }[] = [];

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const mountMenu = (props: Record<string, unknown> = {}) => {
  const wrapper = mount(Host, { attachTo: document.body, props });
  mounted.push(wrapper);
  return wrapper;
};

const button = () =>
  document.body.querySelector<HTMLButtonElement>('[data-slot="filter-menu-button"]')!;

async function openMenu() {
  button().click();
  await flushPromises();
  await nextTick();
}

const press = (target: EventTarget, key: string, init: KeyboardEventInit = {}) => {
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key,
      ...init,
    }),
  );
};

const typeInto = async (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
  await nextTick();
};

const pointerMove = (target: Element, pointerType: string) => {
  const event = new MouseEvent("pointermove", { bubbles: true });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  target.dispatchEvent(event);
};

describe("FilterMenu", () => {
  it("opens the fields, opens a field's values, and reports a choice", async () => {
    const wrapper = mountMenu();
    await openMenu();

    const fields = document.body.querySelector<HTMLElement>('[role="listbox"]');
    expect(fields?.getAttribute("aria-label")).toBe("Filter");
    expect([...document.body.querySelectorAll('[data-slot="filter-menu-field"]')]).toHaveLength(2);

    document.body.querySelector<HTMLElement>('[data-slot="filter-menu-field"]')!.click();
    await flushPromises();
    await nextTick();
    const values = [...document.body.querySelectorAll<HTMLElement>('[role="listbox"]')].find(
      (list) => list.getAttribute("aria-label") === "Status",
    );
    expect(values).toBeTruthy();
    values!.querySelector<HTMLElement>('[data-slot="filter-menu-option"]')!.click();
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ status: ["progress"] }]);
  });

  it("searches the values of every field at once and toggles the found value", async () => {
    const wrapper = mountMenu();
    await openMenu();
    const search = document.body.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Filter"]',
    )!;
    search.value = "done";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await flushPromises();
    const options = [
      ...document.body.querySelectorAll<HTMLElement>('[data-slot="filter-menu-option"]'),
    ];
    expect(options).toHaveLength(1);
    expect(options[0]!.textContent).toContain("Status: Done");
    options[0]!.click();
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ status: ["done"] }]);
  });

  it("shows an applied chip and clears it from its ×", async () => {
    const wrapper = mountMenu({ value: { status: ["done"], assignee: ["kirby"] } });
    const chips = document.body.querySelector<HTMLElement>('[data-testid="chips"]');
    expect(chips?.textContent).toContain("Status: Done");
    document.body.querySelector<HTMLButtonElement>('[aria-label="Clear Status"]')!.click();
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ status: [], assignee: ["kirby"] }]);
    const clearAll = [...document.body.querySelectorAll<HTMLButtonElement>("button")].find(
      (element) => element.textContent?.trim() === "Clear all",
    )!;
    expect(clearAll).toBeTruthy();
    clearAll.click();
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{}]);
  });

  it("opens the single field directly when only one exists", async () => {
    mountMenu({ fields: [FIELDS[1]], value: {} });
    await openMenu();
    const listbox = document.body.querySelector<HTMLElement>('[role="listbox"]');
    expect(listbox?.getAttribute("aria-label")).toBe("Assignee");
    const search = document.body.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Search people"]',
    );
    expect(search).toBeTruthy();
  });

  it("opens the phone sheet instead of the desktop popover", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        media: "",
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    mountMenu();
    expect(button().getAttribute("aria-haspopup")).toBe("dialog");
    button().click();
    await flushPromises();
    await nextTick();
    expect(document.body.querySelector('[role="dialog"]')).toBeTruthy();
    expect(document.body.querySelector('[data-slot="filter-menu-sheet-field"]')).toBeTruthy();
  });

  it("reads updated fields and messages from context", async () => {
    const wrapper = mountMenu();
    await openMenu();
    expect(document.querySelectorAll('[data-slot="filter-menu-field"]')).toHaveLength(2);

    await wrapper.setProps({ fields: [FIELDS[0]!] });
    await wrapper.setProps({ messages: { ...MESSAGES, button: "Refine" } });
    await nextTick();

    expect(document.body.textContent).toContain("Done");
    expect(document.body.textContent).not.toContain("Assignee");
    expect(button().textContent).toContain("Refine");
    expect(button().hasAttribute("aria-label")).toBe(false);
  });

  it("lets caller aria-label and data-slot override button and chip defaults", async () => {
    const wrapper = mount(FilterMenu, {
      attachTo: document.body,
      props: {
        fields: FIELDS,
        value: { status: ["done"] },
        messages: MESSAGES,
        onValueChange: () => {},
      },
      slots: {
        default: () => [
          h(FilterMenuButton, {
            "aria-label": "Custom menu",
            "data-slot": "custom-button",
          }),
          h(FilterMenuChips, {
            "aria-label": "Custom filters",
            "data-slot": "custom-chips",
          }),
        ],
      },
    });
    mounted.push(wrapper);
    await nextTick();
    const custom = document.querySelector<HTMLButtonElement>("[data-slot=custom-button]");
    expect(custom?.getAttribute("aria-label")).toBe("Custom menu");
    const chips = document.querySelector<HTMLElement>("[data-slot=custom-chips]");
    expect(chips?.getAttribute("aria-label")).toBe("Custom filters");
  });

  it("focuses search immediately when initially controlled open", async () => {
    const wrapper = mount(FilterMenu, {
      attachTo: document.body,
      props: {
        fields: FIELDS,
        value: {},
        messages: MESSAGES,
        onValueChange: () => {},
      },
      slots: { default: () => h(FilterMenuButton, { open: true }) },
    });
    mounted.push(wrapper);
    await flushPromises();
    await nextTick();
    const search = document.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Filter"]',
    );
    expect(document.activeElement).toBe(search);
  });

  it("reports a button open once", async () => {
    const onOpenChange = vi.fn();
    const wrapper = mount(FilterMenu, {
      attachTo: document.body,
      props: { fields: FIELDS, value: {}, messages: MESSAGES, onValueChange: () => {} },
      slots: { default: () => h(FilterMenuButton, { onOpenChange }) },
    });
    mounted.push(wrapper);
    button().click();
    await flushPromises();
    await nextTick();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it("starts another field's values at the top", async () => {
    mountMenu();
    await openMenu();
    document.body.querySelector<HTMLElement>('[data-slot="filter-menu-field"]')!.click();
    await flushPromises();
    await nextTick();
    const status = [...document.body.querySelectorAll<HTMLElement>('[role="listbox"]')].find(
      (list) => list.getAttribute("aria-label") === "Status",
    )!;
    status.scrollTop = 80;
    status.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flushPromises();
    await nextTick();

    [...document.body.querySelectorAll<HTMLElement>('[data-slot="filter-menu-field"]')][1]!.click();
    await flushPromises();
    await nextTick();
    const assignee = [...document.body.querySelectorAll<HTMLElement>('[role="listbox"]')].find(
      (list) => list.getAttribute("aria-label") === "Assignee",
    );
    expect(assignee?.scrollTop).toBe(0);
  });

  it("does not pull focus back to the search when values close from outside", async () => {
    mountMenu();
    await openMenu();
    document.body.querySelectorAll<HTMLElement>('[data-slot="filter-menu-field"]')[1]!.click();
    await flushPromises();
    await nextTick();
    const search = document.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Search people"]',
    )!;
    expect(document.activeElement).toBe(search);

    const row = document.body.querySelector<HTMLElement>('[data-slot="filter-menu-field"]')!;
    row.focus();
    row.dispatchEvent(
      Object.assign(new Event("pointerdown", { bubbles: true }), {
        button: 0,
        pointerType: "mouse",
      }),
    );
    await flushPromises();
    await nextTick();

    const outerSearch = document.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Filter"]',
    );
    expect(document.activeElement).not.toBe(outerSearch);
    expect(document.querySelector('[data-slot="filter-menu-values-popup"]')).toBeNull();
  });

  it("navigates fields and search results with the keyboard", async () => {
    const wrapper = mountMenu();
    await openMenu();
    const search = document.body.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Filter"]',
    )!;
    expect(search.getAttribute("aria-activedescendant")).toMatch(/-row-0$/);

    press(search, "Enter", { isComposing: true });
    await flushPromises();
    expect(document.querySelector('[data-slot="filter-menu-values"]')).toBeNull();

    press(search, "ArrowDown");
    await nextTick();
    expect(search.getAttribute("aria-activedescendant")).toMatch(/-row-1$/);
    press(search, "ArrowUp");
    await nextTick();
    expect(search.getAttribute("aria-activedescendant")).toMatch(/-row-0$/);

    await typeInto(search, "done");
    expect(document.querySelectorAll('[data-slot="filter-menu-option"]')).toHaveLength(1);
    press(search, "Enter");
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ status: ["done"] }]);

    await typeInto(search, "missing");
    expect(
      document.body.querySelector('[data-slot="filter-menu-empty"]')?.textContent?.trim(),
    ).toBe('No filter matches "missing"');
    press(search, "ArrowDown");
    press(search, "Enter");
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ status: ["done"] }]);

    await typeInto(search, "");
    press(search, "Escape");
    await flushPromises();
    expect(document.querySelector('[data-slot="filter-menu-list"]')).toBeNull();
  });

  it("supports keyboard selection and back navigation in value panes", async () => {
    const wrapper = mountMenu();
    await openMenu();
    const outerSearch = document.body.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Filter"]',
    )!;

    press(outerSearch, "ArrowRight");
    await flushPromises();
    await nextTick();
    const values = document.body.querySelector<HTMLElement>(
      '[data-slot="filter-menu-values"] [role="listbox"]',
    )!;
    expect(values.getAttribute("aria-activedescendant")).toMatch(/-option-0$/);

    press(values, "End");
    await nextTick();
    expect(values.getAttribute("aria-activedescendant")).toMatch(/-option-1$/);
    press(values, "Home");
    await nextTick();
    expect(values.getAttribute("aria-activedescendant")).toMatch(/-option-0$/);
    press(values, "ArrowDown");
    await nextTick();
    expect(values.getAttribute("aria-activedescendant")).toMatch(/-option-1$/);
    press(values, "ArrowUp");
    press(values, "ArrowDown");
    press(values, " ");
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ status: ["done"] }]);

    press(values, "ArrowLeft");
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[data-slot="filter-menu-values"]')).toBeNull();
    expect(document.activeElement).toBe(outerSearch);

    press(outerSearch, "ArrowRight");
    await flushPromises();
    await nextTick();
    const reopened = document.body.querySelector<HTMLElement>(
      '[data-slot="filter-menu-values"] [role="listbox"]',
    )!;
    press(reopened, "Enter");
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ status: ["done", "progress"] }]);
    press(reopened, "Escape");
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[data-slot="filter-menu-values"]')).toBeNull();
    expect(document.activeElement).toBe(outerSearch);
  });

  it("applies searchable values and empty states in the keyboard flow", async () => {
    const wrapper = mountMenu({ fields: [FIELDS[1]] });
    await openMenu();
    const input = document.body.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Search people"]',
    )!;
    press(input, "Home");
    press(input, " ");
    press(input, "ArrowDown");
    await nextTick();
    expect(input.getAttribute("aria-activedescendant")).toMatch(/-option-1$/);
    press(input, "Enter");
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ assignee: ["tenny"] }]);

    await typeInto(input, "missing");
    expect(
      document.body.querySelector('[data-slot="filter-menu-empty"]')?.textContent?.trim(),
    ).toBe("No people found");
    press(input, "ArrowLeft");
    press(input, "ArrowDown");
    press(input, "Enter");
    await flushPromises();
    expect(document.querySelector('[data-slot="filter-menu-values"]')).toBeTruthy();

    await typeInto(input, "");
    press(input, "ArrowLeft");
    press(input, "Escape");
    await flushPromises();
    expect(document.querySelector('[data-slot="filter-menu-values"]')).toBeNull();
  });

  it("opens field previews after a mouse hover and clears pending timers on leave", async () => {
    mountMenu();
    await openMenu();
    const rows = [
      ...document.body.querySelectorAll<HTMLElement>('[data-slot="filter-menu-field"]'),
    ];

    pointerMove(rows[0]!, "touch");
    await new Promise((resolve) => setTimeout(resolve, 140));
    expect(document.querySelector('[data-slot="filter-menu-values"]')).toBeNull();

    pointerMove(rows[0]!, "mouse");
    rows[0]!.dispatchEvent(new MouseEvent("pointerleave", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 140));
    expect(document.querySelector('[data-slot="filter-menu-values"]')).toBeNull();

    pointerMove(rows[0]!, "mouse");
    await new Promise((resolve) => setTimeout(resolve, 140));
    await flushPromises();
    expect(
      document.body
        .querySelector('[data-slot="filter-menu-values"] [role="listbox"]')
        ?.getAttribute("aria-label"),
    ).toBe("Status");

    pointerMove(rows[1]!, "mouse");
    await new Promise((resolve) => setTimeout(resolve, 140));
    await flushPromises();
    expect(
      document.body.querySelector('[role="combobox"][aria-label="Search people"]'),
    ).toBeTruthy();

    const search = document.activeElement as HTMLInputElement;
    expect(search.getAttribute("role")).toBe("combobox");
    press(search, "Escape");
    await flushPromises();
    expect(document.querySelector('[data-slot="filter-menu-values"]')).toBeNull();
    expect(document.querySelector('[data-slot="filter-menu-list"]')).toBeTruthy();
  });

  it("operates the phone sheet, clear action, field drill-down and back button", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        media: "",
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    const wrapper = mountMenu({
      fields: [{ ...FIELDS[0], icon: "status-icon" }, FIELDS[1]],
      value: { status: ["done"] },
    });
    button().click();
    await flushPromises();
    await nextTick();
    expect(document.body.querySelector('[role="dialog"]')).toBeTruthy();
    expect(button().getAttribute("aria-expanded")).toBe("true");
    expect(
      document.body.querySelector('[data-slot="filter-menu-sheet-field"]')?.textContent?.trim(),
    ).toContain("Done");

    const clearAll = [...document.body.querySelectorAll<HTMLButtonElement>("button")].find(
      (element) => element.textContent?.trim() === "Clear all",
    )!;
    clearAll.click();
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{}]);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-slot="filter-menu-sheet-field"][data-field="status"]',
      )!
      .click();
    await flushPromises();
    await nextTick();
    const back = document.body.querySelector<HTMLButtonElement>(`[aria-label="${MESSAGES.back}"]`)!;
    expect(back).toBeTruthy();
    back.click();
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[data-slot="filter-menu-sheet-field"]')).toBeTruthy();

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-slot="filter-menu-sheet-field"][data-field="assignee"]',
      )!
      .click();
    await flushPromises();
    await nextTick();
    const people = document.body.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Search people"]',
    )!;
    const changesBeforeSearch = wrapper.emitted("change")?.length ?? 0;
    await typeInto(people, "kirby");
    expect(people.getAttribute("aria-activedescendant")).toBeNull();
    press(people, "Enter");
    await flushPromises();
    expect(wrapper.emitted("change")).toHaveLength(changesBeforeSearch);
    press(people, "ArrowDown");
    await nextTick();
    expect(people.getAttribute("aria-activedescendant")).not.toBeNull();
    press(people, "Enter");
    await flushPromises();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ assignee: ["kirby"] }]);

    const done = [...document.body.querySelectorAll<HTMLButtonElement>("button")].find(
      (element) => element.textContent?.trim() === MESSAGES.done,
    )!;
    done.click();
    await flushPromises();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });

  it("opens a phone chip directly in its field sheet without a back button", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        media: "",
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    mountMenu({ value: { status: ["done"] } });
    const trigger = [...document.body.querySelectorAll<HTMLButtonElement>("button")].find(
      (element) => element.textContent?.includes("Status: Done"),
    )!;
    trigger.click();
    await flushPromises();
    await nextTick();
    expect(document.body.querySelector('[role="dialog"]')).toBeTruthy();
    expect(document.body.querySelector(`[aria-label="${MESSAGES.back}"]`)).toBeNull();
    expect(document.body.querySelector('[data-slot="filter-menu-values"]')).toBeTruthy();
  });
});
