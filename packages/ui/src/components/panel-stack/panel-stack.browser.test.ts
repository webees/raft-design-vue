import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref } from "vue";

import "../../styles.css";
import { PanelStack } from "./PanelStack";
import PanelStackBack from "./PanelStackBack.vue";
import PanelStackPage from "./PanelStackPage.vue";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

const Profile = defineComponent({
  setup() {
    const stack = ref<string[]>([]);
    return () =>
      h(
        PanelStack,
        {
          stack: stack.value,
          onStackChange: (next: string[]) => {
            stack.value = next;
          },
        },
        {
          default: () => [
            h(PanelStackPage, null, {
              default: () => [
                h(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      stack.value = ["skills"];
                    },
                  },
                  "Skills",
                ),
                h("button", { type: "button" }, "Channels"),
              ],
            }),
            h(
              PanelStackPage,
              { value: "skills" },
              {
                default: () => [h(PanelStackBack), h("h2", null, "Skills")],
              },
            ),
          ],
        },
      );
  },
});

const current = () =>
  document.querySelector<HTMLElement>('[data-slot="panel-stack-page"][data-current]');

describe("PanelStack focus handoff in a browser", () => {
  it("moves focus to the pushed heading after a real pointer click", async () => {
    mounted.push(mount(Profile, { attachTo: document.body }));
    const opener = document.body.querySelector<HTMLButtonElement>("button")!;
    await userEvent.click(opener);
    await vi.waitFor(() => {
      expect(current()?.textContent).toContain("Skills");
      expect(document.activeElement).toBe(current()?.querySelector("h2"));
    });
  });

  it("preserves focus ownership when the opener was in a portaled overlay", async () => {
    mounted.push(mount(Profile, { attachTo: document.body }));
    const opener = document.body.querySelector<HTMLButtonElement>("button")!;
    const overlay = document.createElement("div");
    overlay.setAttribute("data-raft-ui-overlay", "");
    overlay.tabIndex = -1;
    document.body.append(overlay);
    opener.focus();
    overlay.focus();
    opener.click();
    await vi.waitFor(() => {
      expect(current()?.textContent).toContain("Skills");
      expect(document.activeElement).toBe(current()?.querySelector("h2"));
    });
  });
});
