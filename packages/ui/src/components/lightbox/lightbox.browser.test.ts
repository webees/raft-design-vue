import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import { tabKey } from "../../test/browser-engine";
import Lightbox from "./Lightbox.vue";
import LightboxBody from "./LightboxBody.vue";
import LightboxClose from "./LightboxClose.vue";
import LightboxContent from "./LightboxContent.vue";
import { LightboxTitle, LightboxToolbar } from "./lightbox-parts";

const mounted: VueWrapper[] = [];

function pageScrollLocked() {
  const overflow = (element: Element) => getComputedStyle(element).overflowY;
  return [document.documentElement, document.body].some((element) =>
    /hidden|clip/.test(overflow(element)),
  );
}

function mountLightbox(modal: boolean | "trap-focus") {
  const open = ref(true);
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h("div", [
            h("div", { style: "height:3000px" }, "Page"),
            h(
              Lightbox,
              {
                modal,
                open: open.value,
                "onUpdate:open": (value: boolean) => (open.value = value),
              },
              {
                default: () =>
                  h(
                    LightboxContent,
                    { "aria-label": "Report preview" },
                    {
                      default: () => [
                        h(LightboxToolbar, null, {
                          default: () => [
                            h(LightboxTitle, null, { default: () => "report.pdf" }),
                            h(LightboxClose, { "aria-label": "Close" }, { default: () => "X" }),
                          ],
                        }),
                        h(LightboxBody, null, {
                          default: () =>
                            h("div", [
                              h(
                                "p",
                                { style: "padding:16px 0" },
                                "The needle-in-the-report sentence.",
                              ),
                              h("button", { type: "button" }, "Last link"),
                            ]),
                        }),
                      ],
                    },
                  ),
              },
            ),
          ]);
      },
    }),
    { attachTo: document.body },
  );
  mounted.push(wrapper);
  return { open, wrapper };
}

afterEach(async () => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.replaceChildren();
  document.body.removeAttribute("style");
  document.documentElement.removeAttribute("style");
  window.scrollTo(0, 0);
});

describe("Lightbox document mode in a browser", () => {
  it("locks page scrolling only in the default modal mode", async () => {
    mountLightbox(true);
    await nextTick();
    await vi.waitFor(() => expect(pageScrollLocked()).toBe(true));

    for (const wrapper of mounted.splice(0)) wrapper.unmount();
    await vi.waitFor(() => expect(pageScrollLocked()).toBe(false));

    mountLightbox("trap-focus");
    await vi.waitFor(() =>
      expect(document.querySelector("[data-slot=lightbox-content]")).not.toBeNull(),
    );
    expect(pageScrollLocked()).toBe(false);
    window.scrollTo(0, 200);
    expect(window.scrollY).toBe(200);
  });

  it("keeps a non-modal lightbox over its scrim and closes it from the scrim", async () => {
    const { open } = mountLightbox(false);
    await vi.waitFor(() =>
      expect(document.querySelector("[data-slot=lightbox-backdrop]")).not.toBeNull(),
    );
    const backdrop = document.querySelector<HTMLElement>("[data-slot=lightbox-backdrop]")!;
    const rect = backdrop.getBoundingClientRect();
    expect(rect.width).toBeCloseTo(window.innerWidth, 0);
    expect(rect.height).toBeCloseTo(window.innerHeight, 0);

    backdrop.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    await vi.waitFor(() => expect(open.value).toBe(false));
  });

  it("keeps keyboard focus inside document mode", async () => {
    mountLightbox("trap-focus");
    const content = await vi.waitFor(() => {
      const element = document.querySelector<HTMLElement>("[data-slot=lightbox-content]");
      expect(element).not.toBeNull();
      return element!;
    });
    document.querySelector<HTMLElement>("[data-slot=lightbox-close]")!.focus();
    for (let index = 0; index < 8; index += 1) {
      await userEvent.keyboard(tabKey);
      expect(content.contains(document.activeElement)).toBe(true);
    }
  });
});
