import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import { helperText } from "../../lib/helper-text";
import { Banner, BannerAction, BannerDescription } from ".";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("Banner responsive action placement", () => {
  it("wraps when the description no longer fits beside the action and returns when it does", async () => {
    const width = ref(320);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            "div",
            { style: `width:${width.value}px` },
            h(
              Banner,
              { status: "warning" },
              {
                default: () => [
                  h(BannerDescription, null, {
                    default: () =>
                      h(
                        helperText(
                          "The workspace could not be saved because the connection was interrupted.",
                          { why: "recovery", about: "banner" },
                        ),
                      ),
                  }),
                  h(BannerAction, null, {
                    default: () => h("button", { type: "button" }, "Retry"),
                  }),
                ],
              },
            ),
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);

    await nextTick();
    await vi.waitFor(() => {
      expect(document.querySelector('[data-slot="banner-action"]')?.hasAttribute("data-wrap")).toBe(
        true,
      );
    });

    width.value = 900;
    await nextTick();
    await vi.waitFor(() => {
      expect(document.querySelector('[data-slot="banner-action"]')?.hasAttribute("data-wrap")).toBe(
        false,
      );
    });
  });
});
