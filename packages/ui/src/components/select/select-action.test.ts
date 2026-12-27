import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import {
  Select,
  SelectActionItem,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectList,
  SelectTrigger,
  SelectValue,
} from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

function renderSelect(options: {
  closeOnAction?: boolean;
  multiple?: boolean;
  onAction: (event: Event) => void;
  onOpen?: (open: boolean) => void;
  onValue?: (value: unknown) => void;
}) {
  const Host = defineComponent({
    render: () =>
      h(
        Select,
        {
          defaultOpen: true,
          defaultValue: options.multiple ? ["a"] : "a",
          multiple: options.multiple,
          "onUpdate:open": options.onOpen,
          "onUpdate:modelValue": options.onValue,
        },
        {
          default: () => [
            h(SelectTrigger, { "aria-label": "Letter" }, () =>
              h(SelectValue, {}, { default: () => "Choose" }),
            ),
            h(
              SelectContent,
              { forceMount: true },
              {
                default: () =>
                  h(SelectList, null, {
                    default: () => [
                      h(SelectItem, { value: "a" }, () =>
                        h(SelectItemText, null, { default: () => "Alpha" }),
                      ),
                      h(
                        SelectActionItem,
                        {
                          closeOnAction: options.closeOnAction,
                          label: "Show all choices",
                          "data-testid": "action",
                          onAction: options.onAction,
                        },
                        { default: () => "Show all" },
                      ),
                    ],
                  }),
              },
            ),
          ],
        },
      ),
  });

  return mount(Host, { attachTo: document.body });
}

async function press(element: HTMLElement) {
  element.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
  element.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
  await nextTick();
  await nextTick();
}

describe("SelectActionItem", () => {
  it("runs onAction with the event without changing the value or closing", async () => {
    const onAction = vi.fn();
    const onValue = vi.fn();
    const onOpen = vi.fn();
    const wrapper = renderSelect({ onAction, onValue, onOpen });
    await nextTick();
    await nextTick();

    const action = document.body.querySelector<HTMLElement>('[data-testid="action"]');
    expect(action?.getAttribute("role")).toBe("option");
    expect(action?.getAttribute("data-slot")).toBe("select-action-item");
    expect(action?.getAttribute("aria-label")).toBeNull();

    expect(action).not.toBeNull();
    await press(action as HTMLElement);

    expect(onAction).toHaveBeenCalledOnce();
    expect(onAction.mock.calls[0]?.[0]).toBeInstanceOf(Event);
    expect(onValue).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();

    wrapper.unmount();
  });

  it("closes only when closeOnAction is enabled", async () => {
    const onAction = vi.fn();
    const onOpen = vi.fn();
    const wrapper = renderSelect({ closeOnAction: true, onAction, onOpen });
    await nextTick();
    await nextTick();

    const action = document.body.querySelector<HTMLElement>('[data-testid="action"]');
    await press(action as HTMLElement);

    expect(onAction).toHaveBeenCalledOnce();
    expect(onOpen).toHaveBeenCalledWith(false);

    wrapper.unmount();
  });

  it("never adds an action sentinel to a multiple value", async () => {
    const onAction = vi.fn();
    const onValue = vi.fn();
    const wrapper = renderSelect({ multiple: true, onAction, onValue });
    await nextTick();
    await nextTick();

    const action = document.body.querySelector<HTMLElement>('[data-testid="action"]');
    await press(action as HTMLElement);

    expect(onAction).toHaveBeenCalledOnce();
    expect(onValue).not.toHaveBeenCalled();
    expect(action?.getAttribute("aria-selected")).toBe("false");

    wrapper.unmount();
  });
});
