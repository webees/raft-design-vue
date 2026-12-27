import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { h } from "vue";

import FitToolbar from "../fit-toolbar/FitToolbar.vue";
import TooltipProvider from "../tooltip/TooltipProvider.vue";
import ComboboxTagFilter from "./ComboboxTagFilter.vue";
import TagFilter from "./TagFilter.vue";
import TagFilterClear from "./TagFilterClear.vue";
import TagFilterMore from "./TagFilterMore.vue";
import TagFilterTag from "./TagFilterTag.vue";
import TagFilterTrigger from "./TagFilterTrigger.vue";
import { fitTagCount, TRIGGER_ICON } from "./tag-filter";

afterEach(() => {
  document.body.innerHTML = "";
});

const same = (value: string) => value;
const removeLabel = (label: string) => `Remove ${label}`;
const assigneeLabel = (labels: readonly string[]) => `Assignee: ${labels.join(", ")}`;
const ITEMS = ["Kirby", "Tenny", "Lagoon"];

function mountFilter(value: string[], extra: Record<string, unknown> = {}) {
  const onValueChange = vi.fn();
  const wrapper = mount(ComboboxTagFilter, {
    attachTo: document.body,
    props: {
      name: "Assignee",
      items: ITEMS,
      value,
      onValueChange,
      labelOf: same,
      valueLabel: assigneeLabel,
      clearFilterLabel: "Clear Assignee",
      clearLabel: "Clear",
      removeLabel,
      maxTagCount: 2,
      ...extra,
    },
  });
  return { wrapper, onValueChange };
}

const byRole = (role: string, name?: string) =>
  [
    ...document.body.querySelectorAll(
      role === "button" ? 'button:not([role]), [role="button"]' : `[role="${role}"]`,
    ),
  ].filter((el) => name === undefined || el.getAttribute("aria-label") === name) as unknown as [
    HTMLElement,
    ...HTMLElement[],
  ];

describe("fitTagCount", () => {
  const base = { fixed: 100, more: 20, gap: 4 };
  it("keeps every tag when they all fit", () => {
    expect(fitTagCount({ ...base, tags: [50, 50], room: 300 })).toBe(2);
  });
  it("folds the tags that don't fit into +N, counting +N's own width", () => {
    expect(fitTagCount({ ...base, tags: [50, 50, 50], room: 220 })).toBe(1);
    expect(fitTagCount({ ...base, tags: [50, 50, 50], room: 232 })).toBe(2);
  });
  it("always keeps one tag", () => {
    expect(fitTagCount({ ...base, tags: [50, 50], room: 10 })).toBe(1);
  });
  it("is 0 with no tags", () => {
    expect(fitTagCount({ ...base, tags: [], room: 10 })).toBe(0);
  });
});

describe("ComboboxTagFilter", () => {
  it("unset, is one trigger that says the filter's name", () => {
    mountFilter([]);
    const group = byRole("group", "Assignee")[0];
    expect(group.hasAttribute("data-has-value")).toBe(false);
    expect(byRole("combobox")[0].textContent?.trim()).toBe("Assignee");
    expect(byRole("button")).toHaveLength(0);
  });

  it("applied, names every value on the trigger, hidden ones included", () => {
    mountFilter(["Kirby", "Tenny", "Lagoon"]);
    const group = byRole("group", "Assignee")[0];
    expect(group.hasAttribute("data-has-value")).toBe(true);
    const trigger = byRole("combobox", "Assignee: Kirby, Tenny, Lagoon")[0];
    expect(trigger.getAttribute("title")).toBe("Assignee: Kirby, Tenny, Lagoon");
    expect(group.textContent).toContain("+1");
    expect(byRole("button", "Remove Lagoon")).toHaveLength(0);
  });

  it("has two Tab stops: the trigger and the clear x", () => {
    mountFilter(["Kirby", "Tenny"]);
    expect((byRole("button", "Remove Kirby")[0] as HTMLButtonElement).tabIndex).toBe(-1);
    expect((byRole("button", "Remove Tenny")[0] as HTMLButtonElement).tabIndex).toBe(-1);
    expect((byRole("button", "Clear Assignee")[0] as HTMLButtonElement).tabIndex).toBe(0);
  });

  it("clears the filter with the clear x", async () => {
    const { onValueChange } = mountFilter(["Kirby", "Tenny"]);
    byRole("button", "Clear Assignee")[0].click();
    await Promise.resolve();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("removes one value with its tag's x", async () => {
    const { onValueChange } = mountFilter(["Kirby", "Tenny"]);
    byRole("button", "Remove Kirby")[0].click();
    await Promise.resolve();
    expect(onValueChange).toHaveBeenLastCalledWith(["Tenny"]);
  });

  it("without clearable, has no clear x", () => {
    mountFilter(["Kirby"], { clearable: false });
    expect(byRole("button", "Clear Assignee")).toHaveLength(0);
  });

  it("marks itself active while it has a value", () => {
    mountFilter(["Kirby"]);
    expect(byRole("group", "Assignee")[0].hasAttribute("data-active")).toBe(true);
  });
});

const GROUPS = [
  { items: ["me", "none"] },
  { label: "People", items: ["Kirby", "Tenny"] },
  { label: "Bots", items: ["Scout"] },
];
const LABELS: Record<string, string> = { me: "Me", none: "Unassigned" };
const labelOf = (v: string) => LABELS[v] ?? v;

describe("ComboboxTagFilter's groups", () => {
  it("shows each group's heading, none for a group without one, and a separator between groups", async () => {
    mountFilter([], { groups: GROUPS, labelOf, open: true });
    await nextTick();
    const list = byRole("listbox")[0];
    const headings = [...list.querySelectorAll('[data-slot="combobox-group-label"]')].map((el) =>
      el.textContent?.trim(),
    );
    expect(headings).toEqual(["People", "Bots"]);
    expect(list.querySelectorAll('[data-slot="combobox-group"]')).toHaveLength(3);
    expect(list.querySelectorAll('[data-slot="tag-filter-group-separator"]')).toHaveLength(2);
    expect(
      [...list.querySelectorAll('[role="option"]')].map((el) => el.textContent?.trim()),
    ).toEqual(["Me", "Unassigned", "Kirby", "Tenny", "Scout"]);
  });

  it("keys each group by its place, so two groups with one heading both show", async () => {
    mountFilter([], {
      groups: [
        { label: "People", items: ["Kirby"] },
        { label: "People", items: ["Scout"] },
      ],
      open: true,
    });
    await nextTick();
    expect([...document.querySelectorAll('[role="option"]')]).toHaveLength(2);
  });
});

const HANDLES: Record<string, string> = { Kirby: "kirby-bot", Tenny: "tenny", Lagoon: "lagoon" };
const byNameAndHandle = (v: string) => `${v} ${HANDLES[v] ?? ""}`;
const SEARCH_ROW = { label: "Search people", placeholder: "Search" };
const ACCENTED: Record<string, string> = {
  Kirby: "Kirby José",
  Tenny: "Tenny tenny",
  Lagoon: "Lagoon",
};
const accented = (v: string) => ACCENTED[v] ?? v;

const setSearch = async (text: string) => {
  await nextTick();
  const input = document.body.querySelector<HTMLInputElement>('input[aria-label="Search people"]');
  if (!input) throw new Error("search input not rendered");
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await nextTick();
};

const optionTexts = () =>
  [...document.body.querySelectorAll('[role="option"]')].map((el) => el.textContent?.trim());

describe("ComboboxTagFilter's search text, disabled and active", () => {
  it("matches what searchTextOf gives, a handle as well as the name", async () => {
    mountFilter([], { searchTextOf: byNameAndHandle, search: SEARCH_ROW, open: true });
    await setSearch("bot");
    expect(optionTexts()).toEqual(["Kirby"]);
  });

  it("matches searchTextOf accents and punctuation ignored", async () => {
    mountFilter([], { searchTextOf: accented, search: SEARCH_ROW, open: true });
    await setSearch("jose");
    expect(optionTexts()).toEqual(["Kirby"]);
    await setSearch("@tenny");
    expect(optionTexts()).toEqual(["Tenny"]);
  });

  it("matches labelOf without searchTextOf", async () => {
    mountFilter([], { search: SEARCH_ROW, open: true });
    await setSearch("bot");
    expect(optionTexts()).toEqual([]);
  });

  it("keeps non-Latin letters searchable", async () => {
    mountFilter([], {
      items: ["张三", "李四", "Ёлка"],
      search: SEARCH_ROW,
      open: true,
    });
    await setSearch("张");
    expect(optionTexts()).toEqual(["张三"]);
    await setSearch("елка");
    expect(optionTexts()).toEqual(["Ёлка"]);
  });

  it("clears the search when a controlled list closes", async () => {
    const { wrapper } = mountFilter([], { search: SEARCH_ROW, open: true });
    await setSearch("kirby");
    expect(optionTexts()).toEqual(["Kirby"]);

    await wrapper.setProps({ open: false });
    await nextTick();
    await wrapper.setProps({ open: true });
    await flushPromises();
    await nextTick();

    expect(optionTexts()).toEqual(ITEMS);
    expect(
      document.body.querySelector<HTMLInputElement>('input[aria-label="Search people"]')?.value,
    ).toBe("");
  });

  it("clears once from the menu header", async () => {
    const { onValueChange } = mountFilter(["Kirby"], { search: SEARCH_ROW, open: true });
    await flushPromises();
    await nextTick();
    const clear = document.body.querySelector<HTMLButtonElement>(
      'button[data-slot="combobox-clear"][aria-label="Clear"]',
    );
    expect(clear).toBeTruthy();
    clear!.click();
    await nextTick();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("disabled, its trigger can't open the list", async () => {
    mountFilter([], { disabled: true });
    const trigger = byRole("combobox")[0];
    expect(
      trigger.hasAttribute("disabled") ||
        trigger.getAttribute("aria-disabled") === "true" ||
        trigger.hasAttribute("data-disabled"),
    ).toBe(true);
    trigger.click();
    await Promise.resolve();
    expect(byRole("listbox")).toHaveLength(0);
  });
});

describe("ComboboxTagFilter's open", () => {
  it("opens and closes as the page says, and tells it when the person opens it", async () => {
    const onOpenChange = vi.fn();
    const base = {
      name: "Assignee",
      items: ITEMS,
      value: [],
      onValueChange: vi.fn(),
      labelOf: same,
      valueLabel: assigneeLabel,
      clearFilterLabel: "Clear Assignee",
      clearLabel: "Clear",
      removeLabel,
      onOpenChange,
      open: false,
    };
    const wrapper = mount(ComboboxTagFilter, { attachTo: document.body, props: base });
    await nextTick();
    expect(byRole("listbox")).toHaveLength(0);
    byRole("combobox")[0].click();
    await nextTick();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(byRole("listbox")).toHaveLength(0);
    await wrapper.setProps({ open: true });
    await nextTick();
    expect(byRole("listbox")).toHaveLength(1);
    await wrapper.setProps({ open: false });
    await nextTick();
    await nextTick();
    expect(byRole("listbox")).toHaveLength(0);
  });

  it("does not keep focus in search when opened by touch", async () => {
    mountFilter([], { search: SEARCH_ROW });
    const trigger = byRole("combobox")[0];
    trigger.dispatchEvent(
      Object.assign(new Event("pointerdown", { bubbles: true }), { pointerType: "touch" }),
    );
    trigger.click();
    await flushPromises();
    await nextTick();

    expect(byRole("listbox")).toHaveLength(1);
    expect(document.activeElement).toBe(trigger);
  });
});

describe("ComboboxTagFilter in a FitToolbar", () => {
  it("takes the toolbar's tags and label steps", async () => {
    mount(TooltipProvider, {
      attachTo: document.body,
      slots: {
        default: () =>
          h(
            FitToolbar,
            {},
            {
              default: () =>
                h(ComboboxTagFilter, {
                  name: "Assignee",
                  items: ITEMS,
                  value: ["Kirby", "Tenny"],
                  onValueChange: () => {},
                  labelOf: same,
                  valueLabel: assigneeLabel,
                  clearFilterLabel: "Clear Assignee",
                  clearLabel: "Clear",
                  removeLabel,
                  tagsOrder: 1,
                  labelOrder: 2,
                }),
            },
          ),
      },
    });
    await nextTick();
    const group = byRole("group", "Assignee")[0];
    expect(group.getAttribute("data-fit-id")).toBeTruthy();
    expect(group.getAttribute("data-fit-steps")).toContain("tags:1");
    expect(group.getAttribute("data-fit-steps")).toContain("label:2");
    expect(group.getAttribute("data-fit-needs-icon")).toBeTruthy();
  });

  it("keeps a supplied icon as a direct child of the trigger content", async () => {
    mount(TooltipProvider, {
      attachTo: document.body,
      slots: {
        default: () =>
          h(
            FitToolbar,
            {},
            {
              default: () =>
                h(ComboboxTagFilter, {
                  name: "Assignee",
                  icon: h("svg", { "data-testid": "assignee-icon" }),
                  items: ITEMS,
                  value: [],
                  onValueChange: () => {},
                  labelOf: same,
                  valueLabel: assigneeLabel,
                  clearFilterLabel: "Clear Assignee",
                  clearLabel: "Clear",
                  removeLabel,
                }),
            },
          ),
      },
    });
    await nextTick();
    expect(document.body.querySelector(TRIGGER_ICON)).toBeTruthy();
    expect(
      document.body
        .querySelector('[data-slot="tag-filter-trigger"]')
        ?.querySelector(':scope > [data-testid="assignee-icon"]'),
    ).toBeTruthy();
  });
});

describe("TagFilter caller attributes", () => {
  it("lets callers override the group semantics", () => {
    const wrapper = mount(TagFilter, {
      props: { name: "Assignee" },
      attrs: {
        role: "region",
        "aria-label": "Custom assignee",
        "data-slot": "custom-filter",
        "data-has-value": "custom-value",
        "data-active": "custom-active",
        "data-wrap": "custom-wrap",
      },
    });
    const node = wrapper.element as HTMLElement;
    expect(node.getAttribute("role")).toBe("region");
    expect(node.getAttribute("aria-label")).toBe("Custom assignee");
    expect(node.getAttribute("data-slot")).toBe("custom-filter");
    expect(node.getAttribute("data-has-value")).toBe("custom-value");
    expect(node.getAttribute("data-active")).toBe("custom-active");
    expect(node.getAttribute("data-wrap")).toBe("custom-wrap");
  });

  it("lets callers override the trigger semantics", () => {
    const wrapper = mount(TagFilterTrigger, {
      attrs: {
        role: "option",
        "aria-label": "Custom trigger",
        "aria-haspopup": "dialog",
        "aria-expanded": "true",
        title: "Custom title",
        "data-slot": "custom-trigger",
        "data-has-value": "custom-value",
      },
    });
    const node = wrapper.element as HTMLElement;
    expect(node.getAttribute("role")).toBe("option");
    expect(node.getAttribute("aria-label")).toBe("Custom trigger");
    expect(node.getAttribute("aria-haspopup")).toBe("dialog");
    expect(node.getAttribute("aria-expanded")).toBe("true");
    expect(node.getAttribute("title")).toBe("Custom title");
    expect(node.getAttribute("data-slot")).toBe("custom-trigger");
    expect(node.getAttribute("data-has-value")).toBe("custom-value");
  });

  it("lets callers override the more, clear, and tag semantics", () => {
    const more = mount(TagFilterMore, {
      props: { count: 3 },
      attrs: { "aria-hidden": "false", "data-slot": "custom-more", title: "More" },
    });
    expect((more.element as HTMLElement).getAttribute("aria-hidden")).toBe("false");
    expect((more.element as HTMLElement).getAttribute("data-slot")).toBe("custom-more");
    expect((more.element as HTMLElement).getAttribute("title")).toBe("More");

    const clear = mount(TagFilterClear, {
      attrs: {
        "aria-label": "Custom clear",
        "data-slot": "custom-clear",
        tabindex: "5",
      },
    });
    expect((clear.element as HTMLElement).getAttribute("aria-label")).toBe("Custom clear");
    expect((clear.element as HTMLElement).getAttribute("data-slot")).toBe("custom-clear");
    expect((clear.element as HTMLElement).getAttribute("tabindex")).toBe("5");

    const tag = mount(TagFilterTag, {
      props: { removeLabel: "Remove Kirby" },
      attrs: { "data-slot": "custom-tag", title: "Custom tag" },
      slots: { default: () => "Kirby" },
    });
    expect((tag.element as HTMLElement).getAttribute("data-slot")).toBe("custom-tag");
    expect((tag.element as HTMLElement).getAttribute("title")).toBe("Custom tag");
  });
});
