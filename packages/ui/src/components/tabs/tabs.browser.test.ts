import { mount, type VueWrapper } from "@vue/test-utils";
import { cdp, userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import { isChromium } from "../../test/browser-engine";
import Tabs from "./Tabs.vue";
import TabsList from "./TabsList.vue";
import TabsPanel from "./TabsPanel.vue";
import TabsTab from "./TabsTab.vue";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

interface TabsOptions {
  activationMode?: "automatic" | "manual";
  placement?: "top" | "bottom" | "left" | "right";
  value?: string;
}

function mountTabs(options: TabsOptions = {}) {
  const value = ref(options.value ?? "chat");
  const onValueChange = vi.fn();
  const onClick = vi.fn();
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          "div",
          { style: "width:480px;height:220px" },
          h(
            Tabs,
            {
              modelValue: value.value,
              activationMode: options.activationMode ?? "automatic",
              placement: options.placement ?? "top",
              "onUpdate:modelValue": (next: string | number) => {
                value.value = String(next);
                onValueChange(next);
              },
            },
            {
              default: () => [
                h(
                  TabsList,
                  { ariaLabel: "Views" },
                  {
                    default: () => [
                      h(TabsTab, { value: "chat" }, { default: () => "Chat" }),
                      h(
                        TabsTab,
                        { value: "disabled", disabled: true },
                        { default: () => "Disabled" },
                      ),
                      h(TabsTab, { value: "tasks", onClick }, { default: () => "Tasks" }),
                    ],
                  },
                ),
                h(TabsPanel, { value: "chat" }, { default: () => "Chat panel" }),
                h(TabsPanel, { value: "disabled" }, { default: () => "Disabled panel" }),
                h(TabsPanel, { value: "tasks" }, { default: () => "Tasks panel" }),
              ],
            },
          ),
        );
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  const root = wrapper.element as HTMLElement;
  return {
    wrapper,
    value,
    onValueChange,
    onClick,
    tab: (name: string) =>
      Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]')).find(
        (element) => element.textContent?.trim() === name,
      )!,
  };
}

async function touch(type: "touchStart" | "touchMove" | "touchEnd", x: number, y: number) {
  await cdp().send("Input.dispatchTouchEvent", {
    type,
    touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }],
  });
}

describe("Tabs keyboard focus and activation in a browser", () => {
  it("roves with arrows, skips disabled tabs, wraps with Home and End, and activates automatically", async () => {
    const { value, tab } = mountTabs();
    const chat = tab("Chat");
    const tasks = tab("Tasks");
    chat.focus();

    await userEvent.keyboard("{ArrowRight}");
    await nextTick();
    expect(document.activeElement).toBe(tasks);
    expect(value.value).toBe("tasks");
    expect(tasks.getAttribute("aria-selected")).toBe("true");

    await userEvent.keyboard("{Home}");
    await nextTick();
    expect(document.activeElement).toBe(chat);
    expect(value.value).toBe("chat");

    await userEvent.keyboard("{End}");
    await nextTick();
    expect(document.activeElement).toBe(tasks);
    expect(value.value).toBe("tasks");

    await userEvent.keyboard("{ArrowRight}");
    await nextTick();
    expect(document.activeElement).toBe(chat);
    expect(value.value).toBe("chat");
  });

  it("moves focus without switching in manual mode until Enter, and follows vertical arrows", async () => {
    const { value, tab } = mountTabs({
      activationMode: "manual",
      placement: "left",
    });
    const chat = tab("Chat");
    const tasks = tab("Tasks");
    chat.focus();

    await userEvent.keyboard("{ArrowDown}");
    await nextTick();
    expect(document.activeElement).toBe(tasks);
    expect(value.value).toBe("chat");
    expect(tasks.getAttribute("aria-selected")).toBe("false");

    await userEvent.keyboard("{Enter}");
    await nextTick();
    expect(value.value).toBe("tasks");
    expect(tasks.getAttribute("aria-selected")).toBe("true");
  });
});

describe.skipIf(!isChromium)("Tabs touch activation in a browser", () => {
  it("switches once at lift, before the browser click, and swallows the echo click", async () => {
    const { onValueChange, onClick, tab } = mountTabs();
    const tasks = tab("Tasks");
    const box = tasks.getBoundingClientRect();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    let switchesAtLift = -1;
    let clicksAtLift = -1;
    const atLift = () => {
      switchesAtLift = onValueChange.mock.calls.length;
      clicksAtLift = onClick.mock.calls.length;
    };
    document.addEventListener("touchend", atLift, { once: true });

    await touch("touchStart", x, y);
    await touch("touchEnd", x, y);
    document.removeEventListener("touchend", atLift);
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(switchesAtLift).toBe(1);
    expect(clicksAtLift).toBe(1);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("tasks");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(tasks.getAttribute("aria-selected")).toBe("true");
  });

  it("does not switch when a touch moves beyond the tap slop", async () => {
    const { onValueChange, tab } = mountTabs();
    const tasks = tab("Tasks");
    const box = tasks.getBoundingClientRect();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await touch("touchStart", x, y);
    for (let step = 1; step <= 4; step++) {
      await touch("touchMove", x + step * 6, y);
    }
    await touch("touchEnd", x + 24, y);
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(onValueChange).not.toHaveBeenCalled();
  });
});
