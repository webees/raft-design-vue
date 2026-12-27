import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";

import ComboboxSelect from "./ComboboxSelect.vue";
import type { ComboboxSelectOption, ComboboxSelectValue } from "./combobox-select.types";

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Bravo" },
  { value: "c", label: "Charlie" },
];

const option = (text: string) =>
  Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]')).find((element) =>
    element.textContent?.includes(text),
  )!;

describe("ComboboxSelect", () => {
  it("filters, highlights and selects with the keyboard", async () => {
    const wrapper = mount(ComboboxSelect, {
      props: { options, "aria-label": "Pick one" },
      attachTo: document.body,
    });
    const input = wrapper.find("input");

    await input.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    const list = document.body.querySelector("[id][role=listbox]");
    expect(list).not.toBeNull();

    await input.trigger("keydown", { key: "ArrowDown" });
    expect(input.attributes("aria-activedescendant")).toBe(`${list!.id}-1`);

    await input.trigger("keydown", { key: "Enter" });
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["b"]);
    expect(wrapper.emitted("value-change")?.at(-1)).toEqual(["b", options[1]]);
    expect(document.body.querySelector("[role=listbox]")).toBeNull();
    wrapper.unmount();
  });

  it("closes on Escape", async () => {
    const wrapper = mount(ComboboxSelect, {
      props: { options, defaultOpen: true },
      attachTo: document.body,
    });

    await wrapper.find("input").trigger("keydown", { key: "Escape" });
    await nextTick();

    expect(document.body.querySelector("[role=listbox]")).toBeNull();
    wrapper.unmount();
  });

  it("creates a missing option, appends it to the list, and clears the query after selection", async () => {
    const onCreate = vi.fn((query: string) => ({ value: `new:${query}`, label: query }));
    const onValueChange = vi.fn();
    const wrapper = mount(ComboboxSelect, {
      props: {
        options,
        defaultOpen: true,
        create: true,
        onCreate,
        onValueChange,
        "aria-label": "Pick one",
      },
      attachTo: document.body,
    });
    const input = wrapper.find("input");

    await input.setValue("Delta");
    expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(1);
    expect(option("Create")).toBeTruthy();

    option("Create").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();

    expect(onCreate).toHaveBeenCalledWith("Delta");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["new:Delta"]);
    expect(onValueChange).toHaveBeenLastCalledWith("new:Delta", {
      value: "new:Delta",
      label: "Delta",
    });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(input.element.value).toBe("");
    expect(document.body.querySelector("[role=listbox]")).toBeNull();

    await input.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(option("Delta")).toBeTruthy();
    wrapper.unmount();
  });

  it("toggles multiple selections and removes a chip without changing the other values", async () => {
    const wrapper = mount(ComboboxSelect, {
      props: {
        options,
        multiple: true,
        defaultValue: ["a"],
        defaultOpen: true,
        "aria-label": "Pick many",
      },
      attachTo: document.body,
    });

    option("Alpha").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[]]);

    option("Bravo").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["b"]]);

    await wrapper.find("input").trigger("keydown", { key: "Backspace" });
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
    expect(wrapper.find('[aria-label="Remove Bravo"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("clears every value through the clear button and reports the clear callback once", async () => {
    const onClear = vi.fn();
    const wrapper = mount(ComboboxSelect, {
      props: {
        options,
        multiple: true,
        defaultValue: ["a", "b"],
        clearable: true,
        showArrow: false,
        defaultOpen: true,
        onClear,
        "aria-label": "Pick many",
      },
      attachTo: document.body,
    });

    await wrapper.find('[aria-label="Clear selection"]').trigger("click");
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
    expect(wrapper.emitted("clear")).toHaveLength(1);
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(wrapper.find('[aria-label="Remove Alpha"]').exists()).toBe(false);
    expect(wrapper.find('[aria-label="Remove Bravo"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("reports remote searches and exposes loading and empty states", async () => {
    const onSearch = vi.fn();
    const onInputValueChange = vi.fn();
    const wrapper = mount(ComboboxSelect, {
      props: {
        options: [],
        defaultOpen: true,
        remote: true,
        loading: true,
        onSearch,
        onInputValueChange,
        "aria-label": "Remote options",
      },
      attachTo: document.body,
    });

    expect(document.body.textContent).toContain("Loading");
    await wrapper.find("input").setValue("rea");
    expect(onSearch).toHaveBeenLastCalledWith("rea");
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onInputValueChange).toHaveBeenLastCalledWith("rea");
    expect(wrapper.emitted("search")?.at(-1)).toEqual(["rea"]);
    expect(wrapper.emitted("update:inputValue")?.at(-1)).toEqual(["rea"]);

    await wrapper.setProps({ loading: false });
    expect(document.body.textContent).toContain("No options found");
    wrapper.unmount();
  });

  it("honours a false filter and a custom predicate", async () => {
    const disabledFilter = mount(ComboboxSelect, {
      props: {
        options,
        defaultOpen: true,
        filter: false,
        "aria-label": "Unfiltered",
      },
      attachTo: document.body,
    });
    await disabledFilter.find("input").setValue("zzz");
    expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(3);
    disabledFilter.unmount();

    const predicateFilter = mount(ComboboxSelect, {
      props: {
        options,
        defaultOpen: true,
        filter: (query: string, candidate: ComboboxSelectOption) =>
          String(candidate.value).startsWith(query),
        "aria-label": "Predicate",
      },
      attachTo: document.body,
    });
    await predicateFilter.find("input").setValue("b");
    expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(1);
    expect(option("Bravo")).toBeTruthy();
    predicateFilter.unmount();
  });

  it("skips disabled options while navigating and never chooses them", async () => {
    const withDisabled = [
      options[0]!,
      { value: "x", label: "Unavailable", disabled: true },
      options[1]!,
    ];
    const wrapper = mount(ComboboxSelect, {
      props: {
        options: withDisabled,
        defaultOpen: true,
        "aria-label": "Disabled options",
      },
      attachTo: document.body,
    });
    const input = wrapper.find("input");

    await input.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(input.attributes("aria-activedescendant")).toContain("-2");
    expect(option("Unavailable").getAttribute("aria-disabled")).toBe("true");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["b"]);
    wrapper.unmount();
  });

  it("renders grouped options and suppresses focus-driven opening after a choice", async () => {
    const grouped = [
      {
        type: "group" as const,
        key: "frameworks",
        label: "Frameworks",
        children: options.slice(0, 2),
      },
      { type: "group" as const, key: "other", label: "Other", children: options.slice(2) },
    ];
    const wrapper = mount(ComboboxSelect, {
      props: {
        options: grouped,
        defaultOpen: true,
        "aria-label": "Grouped",
      },
      attachTo: document.body,
    });

    expect(document.body.textContent).toContain("Frameworks");
    expect(document.body.textContent).toContain("Other");
    option("Alpha").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    await wrapper.find("input").trigger("focus");
    await nextTick();
    expect(document.body.querySelector("[role=listbox]")).toBeNull();
    wrapper.unmount();
  });

  it("ignores interactions when readonly and keeps the input non-editable", async () => {
    const wrapper = mount(ComboboxSelect, {
      props: {
        options,
        defaultValue: "a",
        readOnly: true,
        clearable: true,
        showArrow: false,
        "aria-label": "Readonly",
      },
      attachTo: document.body,
    });
    const input = wrapper.find("input");

    expect(input.attributes("readonly")).toBeDefined();
    await input.trigger("focus");
    await input.trigger("keydown", { key: "ArrowDown" });
    expect(document.body.querySelector("[role=listbox]")).toBeNull();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();
  });

  it("supports the value alias, fallback records, legacy aliases and skipped creation", async () => {
    const fallbackOption = vi.fn((value: ComboboxSelectValue) => ({
      value,
      label: `Fallback ${value}`,
    }));
    const onCreate = vi.fn(() => null);
    const wrapper = mount(ComboboxSelect, {
      props: {
        options,
        value: ["a", "missing"],
        multiple: true,
        fallbackOption,
        readonly: true,
        inputProps: { required: true },
        create: true,
        defaultInputValue: "brand-new",
        defaultOpen: true,
        onCreate,
        "aria-label": "Pick many",
      },
      attachTo: document.body,
    });
    await nextTick();
    expect(fallbackOption).toHaveBeenCalledWith("missing");
    expect(wrapper.text()).toContain("Fallback missing");
    const input = wrapper.find("input");
    expect((input.element as HTMLInputElement).readOnly).toBe(true);
    expect((input.element as HTMLInputElement).required).toBe(true);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();

    const createDisabled = mount(ComboboxSelect, {
      props: {
        options,
        create: true,
        defaultInputValue: "new",
        defaultOpen: true,
        onCreate: () => ({ value: "new", label: "New", disabled: true }),
        "aria-label": "Pick one",
      },
      attachTo: document.body,
    });
    await nextTick();
    option("new")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(createDisabled.emitted("update:modelValue")).toBeUndefined();
    createDisabled.unmount();

    const createEmpty = mount(ComboboxSelect, {
      props: {
        options: [],
        create: true,
        defaultInputValue: "empty",
        defaultOpen: true,
        onCreate: () => null,
        "aria-label": "Pick one",
      },
      attachTo: document.body,
    });
    await nextTick();
    option("Create")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(createEmpty.emitted("update:modelValue")).toBeUndefined();
    createEmpty.unmount();
  });

  it("supports render props, capped tags, compact controls and custom overlay styling", async () => {
    const wrapper = mount(ComboboxSelect, {
      props: {
        options: [
          {
            type: "group",
            key: "letters",
            label: h("strong", { class: "group-heading" }, "Letters"),
            children: options,
          },
        ],
        multiple: true,
        defaultValue: ["a", "b"],
        maxTagCount: 0,
        renderTag: (item: ComboboxSelectOption) =>
          h("strong", { class: "custom-tag" }, `Tag:${item.label}`),
        showArrow: false,
        size: "lg",
        status: "warning",
        listMaxHeight: 120,
        inputProps: {
          class: "custom-input",
          style: { width: "12rem" },
          title: "Choose several",
          name: "override-name",
        },
        popupProps: { class: "custom-popup", style: { padding: "3px" } },
        positionerProps: { "data-positioner": "custom" },
      },
      attachTo: document.body,
    });
    const root = wrapper.get(".r-combobox-select");
    expect(root.classes()).toContain("r-combobox-select--lg");
    expect(root.attributes("style")).toContain("--combobox-select-list-max-height: 120px");
    expect(wrapper.findAll(".custom-tag").map((tag) => tag.text())).toEqual([
      "Tag:Alpha",
      "Tag:Bravo",
    ]);
    expect(
      wrapper
        .findAll(".r-combobox-select__chip")
        .every((chip) => chip.attributes("data-overflow") !== undefined),
    ).toBe(true);
    expect(wrapper.get("input").classes()).toContain("custom-input");
    expect((wrapper.get("input").element as HTMLInputElement).style.width).toBe("12rem");
    expect(wrapper.get("input").attributes("name")).toBe("override-name");
    expect(wrapper.find('button[aria-label*="Toggle"]').exists()).toBe(false);

    await wrapper.get("[data-slot=combobox-select]").trigger("click");
    await nextTick();
    const popup = document.body.querySelector(".r-combobox-select__popup");
    expect(popup?.classList.contains("custom-popup")).toBe(true);
    expect((popup as HTMLElement).style.padding).toBe("3px");
    expect(document.body.querySelector('[data-positioner="custom"]')).not.toBeNull();
    expect(document.body.querySelector(".group-heading")?.textContent).toBe("Letters");
    wrapper.unmount();
  });

  it("renders selected labels through renderLabel and reports value/open completion callbacks", async () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    const onOpenChangeComplete = vi.fn();
    const wrapper = mount(ComboboxSelect, {
      props: {
        options,
        value: "a",
        renderLabel: (item: ComboboxSelectOption) =>
          h("strong", { class: "custom-label" }, `Selected:${item.label}`),
        onValueChange,
        onOpenChange,
        onOpenChangeComplete,
        "aria-label": "Choose one",
      },
      attachTo: document.body,
    });
    expect(wrapper.get(".custom-label").text()).toBe("Selected:Alpha");

    await wrapper.get("[data-slot=combobox-select]").trigger("click");
    await nextTick();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(onOpenChangeComplete).toHaveBeenLastCalledWith(true);
    await option("Bravo").click();
    await nextTick();
    expect(onValueChange).toHaveBeenLastCalledWith("b", options[1]!);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
    wrapper.unmount();
  });

  it("keeps the query after selection when requested and blocks creation when filtering is off", async () => {
    const wrapper = mount(ComboboxSelect, {
      props: {
        options,
        create: true,
        filterable: false,
        clearFilterAfterSelect: false,
        onOpenChange: vi.fn(),
        "aria-label": "Choose one",
      },
      attachTo: document.body,
    });
    const input = wrapper.get("input");
    await wrapper.get("[data-slot=combobox-select]").trigger("click");
    await nextTick();
    await input.setValue("new item");
    await nextTick();
    expect(document.body.textContent).not.toContain("Create");
    await option("Bravo").click();
    await nextTick();
    expect((input.element as HTMLInputElement).value).toBe("new item");
    wrapper.unmount();
  });

  it("flips a popup upward when there is more room above the field", async () => {
    const wrapper = mount(ComboboxSelect, {
      props: { options, "aria-label": "Choose one" },
      attachTo: document.body,
    });
    const root = wrapper.get(".r-combobox-select").element as HTMLElement;
    root.getBoundingClientRect = () =>
      ({
        left: 20,
        top: 520,
        bottom: 560,
        width: 240,
        height: 40,
        right: 260,
        x: 20,
        y: 520,
        toJSON: () => ({}),
      }) as DOMRect;
    await wrapper.get("[data-slot=combobox-select]").trigger("click");
    await nextTick();
    const positioner = document.body.querySelector<HTMLElement>(".r-combobox-select__positioner");
    expect(positioner?.style.top).toBe("516px");
    expect(positioner?.style.transform).toBe("translateY(-100%)");
    wrapper.unmount();
  });

  it("keeps phone popups below the field and scrolls a low field into view", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: {
        width: 300,
        height: 400,
        offsetTop: 40,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
    const scrollIntoView = vi.fn();
    const wrapper = mount(ComboboxSelect, {
      props: { options, "aria-label": "Choose one" },
      attachTo: document.body,
    });
    const root = wrapper.get(".r-combobox-select").element as HTMLElement;
    root.getBoundingClientRect = () =>
      ({
        left: 10,
        top: 300,
        bottom: 360,
        width: 280,
        height: 60,
        right: 290,
        x: 10,
        y: 300,
        toJSON: () => ({}),
      }) as DOMRect;
    root.scrollIntoView = scrollIntoView;
    await wrapper.get("[data-slot=combobox-select]").trigger("click");
    await nextTick();
    const positioner = document.body.querySelector<HTMLElement>(".r-combobox-select__positioner");
    expect(positioner?.style.top).toBe("364px");
    expect(root.style.scrollMarginTop).toBe("2.5rem");
    expect(scrollIntoView).toHaveBeenCalled();
    expect(
      document.body.querySelector(".r-combobox-select__popup")?.getAttribute("data-phone"),
    ).toBe("");
    wrapper.unmount();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window, "visualViewport");
  });
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});
