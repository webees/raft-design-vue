import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";

import "../../styles.css";
import ActivityInboxViewport from "./ActivityInboxViewport.vue";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("ActivityInboxViewport scrollbars in a browser", () => {
  it("drives its absolute gutters and scroll state from the rendered frame", async () => {
    const rows = Array.from({ length: 12 }, (_, index) =>
      h("div", { key: index, style: "height: 32px; flex: none" }, `Row ${index}`),
    );
    mounted.push(
      mount(
        {
          setup: () => () =>
            h(
              "div",
              {
                style: "display:flex; flex-direction:column; width:240px; height:120px",
              },
              [h(ActivityInboxViewport, { style: "height: 120px" }, { default: () => rows })],
            ),
        },
        { attachTo: document.body },
      ),
    );

    const frame = document.querySelector<HTMLElement>(
      '[data-slot="activity-inbox-viewport-frame"]',
    )!;
    await vi.waitFor(() => {
      expect(frame.classList.contains("r-scroll-area--absolute-gutters")).toBe(true);
      expect(frame.classList.contains("r-scroll-area--scrollable-y")).toBe(true);
      expect(frame.classList.contains("r-scroll-area--overflow-y-end")).toBe(true);
    });
    expect(frame.querySelector('[data-slot="scroll-area-scrollbar"]')).not.toBeNull();

    const viewport = frame.querySelector<HTMLElement>('[data-slot="activity-inbox-viewport"]')!;
    viewport.scrollTop = viewport.scrollHeight;
    viewport.dispatchEvent(new Event("scroll"));
    await vi.waitFor(() => {
      expect(frame.classList.contains("r-scroll-area--overflow-y-start")).toBe(true);
      expect(frame.classList.contains("r-scroll-area--overflow-y-end")).toBe(false);
      expect(viewport.getAttribute("tabindex")).toBe("0");
    });
  });
});
