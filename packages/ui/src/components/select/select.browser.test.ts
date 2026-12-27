import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref } from "vue";

import "../../styles.css";
import Select from "./Select.vue";
import SelectContent from "./SelectContent.vue";
import SelectIcon from "./SelectIcon.vue";
import SelectItem from "./SelectItem.vue";
import SelectItemIndicator from "./SelectItemIndicator.vue";
import SelectItemText from "./SelectItemText.vue";
import SelectList from "./SelectViewport.vue";
import SelectTrigger from "./SelectTrigger.vue";
import SelectValue from "./SelectValue.vue";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

const listbox = () => document.body.querySelector<HTMLElement>("[role=listbox]");
const trigger = () => document.body.querySelector<HTMLButtonElement>("[role=combobox]")!;
const highlighted = () =>
  Array.from(document.body.querySelectorAll<HTMLElement>("[role=option]")).find((item) =>
    item.hasAttribute("data-highlighted"),
  );

const mountSelect = (initial: string) => {
  const model = ref(initial);
  const values: string[] = [];
  const openChanges: boolean[] = [];
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(
            "div",
            { style: { margin: "120px", width: "240px" } },
            h(
              Select,
              {
                modelValue: model.value,
                "onUpdate:modelValue": (value: unknown) => {
                  const next = value as string;
                  model.value = next;
                  values.push(next);
                },
                "onUpdate:open": (open: boolean) => openChanges.push(open),
                items: { apple: "Apple", banana: "Banana", cherry: "Cherry" },
              },
              {
                default: () => [
                  h(
                    SelectTrigger,
                    { "aria-label": "Fruit" },
                    {
                      default: () => [h(SelectValue), h(SelectIcon)],
                    },
                  ),
                  h(SelectContent, null, {
                    default: () =>
                      h(SelectList, null, {
                        default: () => [
                          h(
                            SelectItem,
                            { value: "apple" },
                            {
                              default: () => [
                                h(SelectItemText, null, { default: () => "Apple" }),
                                h(SelectItemIndicator),
                              ],
                            },
                          ),
                          h(
                            SelectItem,
                            { value: "banana" },
                            {
                              default: () => [
                                h(SelectItemText, null, { default: () => "Banana" }),
                                h(SelectItemIndicator),
                              ],
                            },
                          ),
                          h(
                            SelectItem,
                            { value: "cherry" },
                            {
                              default: () => [
                                h(SelectItemText, null, { default: () => "Cherry" }),
                                h(SelectItemIndicator),
                              ],
                            },
                          ),
                        ],
                      }),
                  }),
                ],
              },
            ),
          );
      },
    }),
    { attachTo: document.body },
  );
  mounted.push(wrapper);
  return { model, openChanges, values };
};

describe("Select in a browser", () => {
  it("opens, moves the highlight, selects with the keyboard, and restores trigger focus", async () => {
    const { model, openChanges, values } = mountSelect("apple");
    trigger().focus();

    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(listbox()).not.toBeNull());
    await vi.waitFor(() => expect(document.activeElement?.getAttribute("role")).toBe("option"));
    expect(highlighted()?.textContent).toContain("Apple");

    await userEvent.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(highlighted()?.textContent).toContain("Banana"));
    expect(document.activeElement).toBe(highlighted());

    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => {
      expect(listbox()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    });
    expect(model.value).toBe("banana");
    expect(values).toEqual(["banana"]);
    expect(openChanges).toEqual([true, false]);
    expect(trigger().textContent).toContain("Banana");
  });

  it("commits a closed-trigger typeahead match without opening the listbox", async () => {
    const { model, openChanges, values } = mountSelect("apple");
    trigger().focus();

    await userEvent.keyboard("ban");
    await vi.waitFor(() => expect(model.value).toBe("banana"));
    expect(values).toEqual(["banana"]);
    expect(openChanges).toEqual([]);
    expect(listbox()).toBeNull();
    expect(trigger().textContent).toContain("Banana");
  });

  it("closes on Escape and outside pointer without changing the value", async () => {
    const first = mountSelect("apple");
    trigger().focus();
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(listbox()).not.toBeNull());

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(listbox()).toBeNull());
    expect(first.model.value).toBe("apple");
    expect(document.activeElement).toBe(trigger());

    const outside = document.body.appendChild(document.createElement("button"));
    outside.type = "button";
    outside.textContent = "Outside";
    outside.style.cssText = "position:fixed;left:8px;top:8px;z-index:9999";
    await userEvent.click(trigger());
    await vi.waitFor(() => expect(listbox()).not.toBeNull());
    outside.focus();
    outside.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerType: "mouse",
      }),
    );
    await vi.waitFor(() => expect(listbox()).toBeNull());
    expect(first.model.value).toBe("apple");
    expect(first.values).toEqual([]);
  });
});
