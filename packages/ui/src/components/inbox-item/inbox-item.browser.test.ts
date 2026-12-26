import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import InboxItem from "./InboxItem.vue";
import InboxItemStatus from "./InboxItemStatus.vue";
import InboxItemTrigger from "./InboxItemTrigger.vue";
import {
  InboxItemBody,
  InboxItemActions,
  InboxItemContent,
  InboxItemLeading,
  InboxItemLine,
  InboxItemLocation,
  InboxItemMarks,
  InboxItemSender,
} from "./inbox-item-parts";
import TooltipProvider from "../tooltip/TooltipProvider.vue";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("InboxItemStatus in a browser", () => {
  it("keeps the pixel tooltip label in sync when its slot text changes", async () => {
    const label = ref("Waiting");
    const Host = defineComponent({
      setup: () => () =>
        h(TooltipProvider, null, {
          default: () =>
            h(InboxItemStatus, { status: "in-progress" }, { default: () => label.value }),
        }),
    });
    mounted.push(mount(Host, { attachTo: document.body }));

    const pixel = document.querySelector<HTMLElement>('[data-slot="inbox-item-status-pixel"]')!;
    expect(pixel.getAttribute("role")).toBe("img");
    expect(pixel.getAttribute("aria-label")).toBe("Waiting");

    label.value = "Complete";
    await nextTick();
    expect(
      document
        .querySelector<HTMLElement>('[data-slot="inbox-item-status-pixel"]')!
        .getAttribute("aria-label"),
    ).toBe("Complete");
  });

  it("switches between the visible word and its pixel from the measured line width", async () => {
    const renderRow = (width: number) =>
      mount(
        defineComponent({
          setup: () => () =>
            h(TooltipProvider, null, {
              default: () =>
                h("div", { style: { width: `${width}px` } }, [
                  h(
                    InboxItem,
                    { density: "compact" },
                    {
                      default: () => [
                        h(InboxItemTrigger, { "aria-labelledby": "status" }),
                        h(InboxItemLeading, null, {
                          default: () => h("span", { style: "width: 36px; height: 36px" }),
                        }),
                        h(InboxItemContent, null, {
                          default: () =>
                            h(InboxItemLine, null, {
                              default: () => [
                                h(InboxItemBody, null, {
                                  default: () => [
                                    h(InboxItemLocation, null, () => "#launch-week ·"),
                                    h(InboxItemSender, null, () => "Mira: "),
                                    "Header bar is in, goldens recorded.",
                                  ],
                                }),
                                h(InboxItemMarks, null, {
                                  default: () =>
                                    h(
                                      InboxItemStatus,
                                      { id: "status", status: "in-review" },
                                      { default: () => "Waiting on you" },
                                    ),
                                }),
                              ],
                            }),
                        }),
                      ],
                    },
                  ),
                ]),
            }),
        }),
        { attachTo: document.body },
      );

    mounted.push(renderRow(300));
    const narrowPixel = () =>
      document.querySelector<HTMLElement>('[data-slot="inbox-item-status-pixel"]')!;
    const narrowWord = () => document.querySelector<HTMLElement>("[data-inbox-item-status-word]")!;
    await vi.waitFor(() => {
      expect(getComputedStyle(narrowPixel()).display).not.toBe("none");
      expect(getComputedStyle(narrowWord()).display).toBe("none");
    });

    mounted.pop()?.unmount();
    document.body.replaceChildren();
    mounted.push(renderRow(520));
    const widePixel = () =>
      document.querySelector<HTMLElement>('[data-slot="inbox-item-status-pixel"]')!;
    const wideWord = () => document.querySelector<HTMLElement>("[data-inbox-item-status-word]")!;
    await vi.waitFor(() => {
      expect(getComputedStyle(widePixel()).display).toBe("none");
      expect(getComputedStyle(wideWord()).display).not.toBe("none");
    });
  });

  it("reveals hover actions only while the row is hovered or contains focus", async () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h("div", { style: "width: 440px" }, [
            h(
              InboxItem,
              { density: "compact", "data-testid": "row" },
              {
                default: () => [
                  h(InboxItemTrigger, { "aria-label": "Open message" }),
                  h(InboxItemContent, null, {
                    default: () => [
                      h(InboxItemBody, null, () => "Message body"),
                      h(
                        InboxItemActions,
                        { reveal: "hover" },
                        {
                          default: () => h("button", { type: "button" }, "Done"),
                        },
                      ),
                    ],
                  }),
                ],
              },
            ),
          ]),
      }),
      { attachTo: document.body },
    );
    mounted.push(wrapper);
    const row = wrapper.get('[data-testid="row"]');
    const actions = wrapper.get('[data-slot="inbox-item-actions"]');
    await vi.waitFor(() => {
      expect(getComputedStyle(actions.element).opacity).toBe("0");
      expect(getComputedStyle(actions.element).pointerEvents).toBe("none");
    });

    await userEvent.hover(row.element);
    await vi.waitFor(() => {
      expect(getComputedStyle(actions.element).opacity).toBe("1");
      expect(getComputedStyle(actions.element).pointerEvents).toBe("auto");
    });

    await userEvent.unhover(row.element);
    await vi.waitFor(() => expect(getComputedStyle(actions.element).opacity).toBe("0"));
    wrapper.get<HTMLElement>("[data-slot='inbox-item-open']").element.focus();
    await vi.waitFor(() => expect(getComputedStyle(actions.element).opacity).toBe("1"));
  });
});
