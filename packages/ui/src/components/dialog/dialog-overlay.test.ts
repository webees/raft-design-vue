import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import { Dialog, DialogOverlay, DialogPortal } from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("DialogOverlay", () => {
  it("renders caller attributes and nested layer styles through a dialog portal", async () => {
    const Host = defineComponent({
      render: () => [
        h(
          Dialog,
          { open: true, modal: true },
          {
            default: () =>
              h(DialogPortal, null, {
                default: () =>
                  h(
                    DialogOverlay,
                    {
                      forceMount: true,
                      layer: 1,
                      nested: true,
                      class: "caller-overlay",
                      "data-slot": "custom-overlay",
                      "data-testid": "overlay",
                    },
                    { default: () => h("span", { "data-testid": "overlay-child" }, "backdrop") },
                  ),
              }),
          },
        ),
      ],
    });

    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    await nextTick();
    const overlay = document.body.querySelector('[data-testid="overlay"]');

    expect(overlay).not.toBeNull();
    expect(overlay?.getAttribute("data-slot")).toBe("custom-overlay");
    expect(overlay?.getAttribute("data-raft-ui-overlay")).toBe("");
    expect(overlay?.classList.contains("caller-overlay")).toBe(true);
    expect(overlay?.classList.contains("z-dialog-layer")).toBe(true);
    expect(overlay?.classList.contains("bg-layer-backdrop-nested")).toBe(true);
    expect(overlay?.querySelector('[data-testid="overlay-child"]')?.textContent).toBe("backdrop");

    wrapper.unmount();
    expect(document.body.querySelector('[data-testid="overlay"]')).toBeNull();
  });
});
