import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import Select from "./Select.vue";
import SelectContent from "./SelectContent.vue";
import SelectIcon from "./SelectIcon.vue";
import { selectItemEntries, selectItemLabels, type SelectItems } from "./select-context";
import SelectItem from "./SelectItem.vue";
import SelectItemIndicator from "./SelectItemIndicator.vue";
import SelectItemText from "./SelectItemText.vue";
import SelectList from "./SelectViewport.vue";
import SelectTrigger from "./SelectTrigger.vue";
import SelectValue from "./SelectValue.vue";

const components = {
  Select,
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectList,
  SelectTrigger,
  SelectValue,
};

describe("Select", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.useRealTimers();
  });

  it("renders a combobox and opens its listbox", async () => {
    const wrapper = mount(
      {
        components,
        template: `
          <Select default-value="balanced">
            <SelectTrigger aria-label="Model">
              <SelectValue placeholder="Choose a model" />
              <SelectIcon />
            </SelectTrigger>
            <SelectContent>
              <SelectList>
                <SelectItem value="fast">
                  <SelectItemText>Fast</SelectItemText>
                  <SelectItemIndicator />
                </SelectItem>
                <SelectItem value="balanced">
                  <SelectItemText>Balanced</SelectItemText>
                  <SelectItemIndicator />
                </SelectItem>
              </SelectList>
            </SelectContent>
          </Select>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();

    const trigger = document.body.querySelector("[role=combobox]");
    expect(trigger).not.toBeNull();
    expect(trigger?.textContent).toContain("Balanced");
    expect(trigger?.className).toContain("border-line-field");
    wrapper.unmount();
  });

  it("opens the listbox and exposes the selected option", async () => {
    const wrapper = mount(
      {
        components,
        template: `
          <Select default-value="b" :default-open="true">
            <SelectTrigger aria-label="Letter">
              <SelectValue placeholder="Pick" />
              <SelectIcon />
            </SelectTrigger>
            <SelectContent>
              <SelectList>
                <SelectItem value="a"><SelectItemText>A</SelectItemText></SelectItem>
                <SelectItem value="b"><SelectItemText>B</SelectItemText></SelectItem>
              </SelectList>
            </SelectContent>
          </Select>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();

    expect(document.body.querySelector("[role=listbox]")).not.toBeNull();
    const selected = document.body.querySelector("[role=option][data-state=checked]");
    expect(selected?.textContent).toContain("B");
    wrapper.unmount();
  });

  it("applies the field chrome", async () => {
    const wrapper = mount(
      {
        components,
        template: `
          <Select chrome="field">
            <SelectTrigger aria-label="Field select">
              <SelectValue placeholder="Pick one" />
              <SelectIcon />
            </SelectTrigger>
          </Select>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();

    expect(document.body.querySelector("[role=combobox]")?.className).toContain("text-field");
    wrapper.unmount();
  });

  it("typeaheads closed options with normalization, commit suppression, and timer reset", async () => {
    vi.useFakeTimers();
    const changes = vi.fn();
    const externalKeydown = vi.fn();
    const items: SelectItems = [
      { label: "Alpha", value: "alpha" },
      { label: "Beta", value: "beta" },
      { value: 1 },
      { label: "Nothing" },
      { items: [{ label: "Nested", value: "nested" }] },
      { value: 9 },
      { value: "" },
    ];
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              Select,
              {
                defaultValue: "alpha",
                items,
                "onUpdate:modelValue": (value: unknown) => changes(value),
              },
              {
                default: () =>
                  h(SelectTrigger, {
                    "aria-label": "Choice",
                    onKeydown: externalKeydown,
                  }),
              },
            );
        },
      }),
      { attachTo: document.body },
    );
    await nextTick();
    const trigger = document.body.querySelector<HTMLElement>("[role=combobox]")!;
    const press = (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", {
        bubbles: true,
        cancelable: true,
        key,
        ...init,
      });
      trigger.dispatchEvent(event);
      return event;
    };

    expect(press("b").defaultPrevented).toBe(true);
    expect(changes).toHaveBeenLastCalledWith("beta");
    expect(externalKeydown).toHaveBeenCalledTimes(1);
    expect(press("e").defaultPrevented).toBe(true);
    expect(changes).toHaveBeenCalledOnce();

    vi.advanceTimersByTime(500);
    expect(press("n").defaultPrevented).toBe(false);
    expect(changes).toHaveBeenCalledOnce();
    expect(press("e").defaultPrevented).toBe(true);
    expect(changes).toHaveBeenLastCalledWith("nested");

    vi.advanceTimersByTime(500);
    expect(press("1").defaultPrevented).toBe(true);
    expect(changes).toHaveBeenLastCalledWith(1);
    vi.advanceTimersByTime(500);
    expect(press("9").defaultPrevented).toBe(true);
    expect(changes).toHaveBeenLastCalledWith(9);

    wrapper.unmount();
  });

  it("does not typeahead while open, disabled, composing, modified, or non-character", async () => {
    const changes = vi.fn();
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              Select,
              {
                defaultOpen: true,
                items: { alpha: "Alpha", beta: "Beta" },
                "onUpdate:modelValue": (value: unknown) => changes(value),
              },
              { default: () => h(SelectTrigger, { "aria-label": "Choice" }) },
            );
        },
      }),
      { attachTo: document.body },
    );
    await nextTick();
    const trigger = document.body.querySelector<HTMLElement>("[role=combobox]")!;
    for (const init of [
      { key: "a" },
      { isComposing: true, key: "a" },
      { key: "a", metaKey: true },
      { key: "a", ctrlKey: true },
      { key: "a", altKey: true },
      { key: "ArrowDown" },
      { key: " " },
    ]) {
      trigger.dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          cancelable: true,
          ...init,
        }),
      );
    }
    expect(changes).not.toHaveBeenCalled();
    wrapper.unmount();

    const blocked = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              Select,
              {
                items: { alpha: "Alpha" },
                "onUpdate:modelValue": (value: unknown) => changes(value),
              },
              {
                default: () =>
                  h(SelectTrigger, {
                    "aria-label": "Choice",
                    onKeydown: (event: KeyboardEvent) => event.preventDefault(),
                  }),
              },
            );
        },
      }),
      { attachTo: document.body },
    );
    await nextTick();
    document.body
      .querySelector<HTMLElement>("[role=combobox]")
      ?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "a" }));
    expect(changes).not.toHaveBeenCalled();
    blocked.unmount();
  });

  it("keeps selected array items stable and emits only new controlled values", async () => {
    const changes = vi.fn();
    const items = { alpha: "Alpha", beta: "Beta" };
    const makeWrapper = (modelValue: string | string[]) =>
      mount(
        defineComponent({
          setup() {
            return () =>
              h(
                Select,
                {
                  items,
                  modelValue,
                  multiple: Array.isArray(modelValue),
                  "onUpdate:modelValue": (value: unknown) => changes(value),
                },
                { default: () => h(SelectTrigger, { "aria-label": "Choice" }) },
              );
          },
        }),
        { attachTo: document.body },
      );
    const multiple = makeWrapper(["alpha", "beta"]);
    await nextTick();
    document.body
      .querySelector<HTMLElement>("[role=combobox]")
      ?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "b" }));
    expect(changes).not.toHaveBeenCalled();
    multiple.unmount();

    const single = makeWrapper("alpha");
    await nextTick();
    document.body
      .querySelector<HTMLElement>("[role=combobox]")
      ?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "b" }));
    expect(changes).toHaveBeenCalledWith("beta");
    single.unmount();
  });

  it("renders fit layout, placeholder sizing, labels, and item collection helpers", async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              Select,
              {
                defaultValue: "none",
                items: [
                  { label: "Alpha", value: "alpha" },
                  { label: "Beta", value: "beta" },
                  { value: "none" },
                ],
              },
              {
                default: () =>
                  h(
                    SelectTrigger,
                    { "aria-label": "Choice", class: "caller-trigger", fit: true },
                    {
                      default: () =>
                        h(
                          SelectValue,
                          {
                            "data-slot": "caller-value",
                            title: "Explicit title",
                            placeholder: "Choose",
                          },
                          { default: () => "Choose" },
                        ),
                    },
                  ),
              },
            );
        },
      }),
      { attachTo: document.body },
    );
    await nextTick();
    const fit = document.body.querySelector("[data-slot=select-value-fit]");
    expect(fit).not.toBeNull();
    expect(
      document.body.querySelectorAll("[data-slot=select-value-sizer] [data-label]"),
    ).toHaveLength(3);
    expect(document.body.querySelector("[data-label=Choose]")).not.toBeNull();
    expect(document.body.querySelector("[data-slot=caller-value]")).not.toBeNull();
    wrapper.unmount();

    const noPlaceholder = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              Select,
              { defaultValue: "alpha", items: { alpha: "Alpha" } },
              {
                default: () =>
                  h(
                    SelectTrigger,
                    { "aria-label": "Choice", fit: true },
                    { default: () => h(SelectValue) },
                  ),
              },
            );
        },
      }),
      { attachTo: document.body },
    );
    await nextTick();
    expect(document.body.querySelector("[data-slot=select-value-sizer]")).not.toBeNull();
    noPlaceholder.unmount();

    expect(selectItemEntries(undefined)).toEqual([]);
    expect(selectItemEntries({ a: "A", b: 2 })).toEqual([
      { label: "A", value: "a" },
      { label: 2, value: "b" },
    ]);
    expect(selectItemLabels([{ value: "x" }, { label: "X", value: "x" }])).toEqual(["X"]);
  });
});
