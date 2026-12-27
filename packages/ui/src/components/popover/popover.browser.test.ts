import { defineComponent, h } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import { Popover } from "./Popover";
import PopoverContent from "./PopoverContent.vue";
import PopoverTrigger from "./PopoverTrigger.vue";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("Popover in a browser", () => {
  it("flips above a bottom-edge trigger, closes on Escape, and restores focus", async () => {
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;inset:auto auto 8px 24px;";
    document.body.append(host);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(Popover, null, {
              default: () => [
                h(PopoverTrigger, null, { default: () => "Open" }),
                h(
                  PopoverContent,
                  { side: "bottom", collisionPadding: 8 },
                  { default: () => h("div", { style: "width:240px;height:220px" }, "Body") },
                ),
              ],
            });
        },
      }),
      { attachTo: host },
    );
    mounted.push(wrapper);
    const trigger = host.querySelector<HTMLButtonElement>("[data-slot=popover-trigger]")!;

    await userEvent.click(trigger);

    await vi.waitFor(() => {
      const content = document.body.querySelector<HTMLElement>("[data-slot=popover-positioner]");
      expect(content?.getAttribute("data-state")).toBe("open");
      expect(content?.getAttribute("data-side")).toBe("top");
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    await userEvent.keyboard("{Escape}");

    await vi.waitFor(() =>
      expect(document.body.querySelector("[data-slot=popover-positioner]")).toBeNull(),
    );
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
  });
});
