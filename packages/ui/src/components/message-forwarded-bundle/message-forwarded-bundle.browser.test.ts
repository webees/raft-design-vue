import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import MessageForwardedBundle from "./MessageForwardedBundle.vue";
import MessageForwardedBundleFooter from "./MessageForwardedBundleFooter.vue";
import MessageForwardedBundleFooterAction from "./MessageForwardedBundleFooterAction.vue";
import MessageForwardedBundleGallery from "./MessageForwardedBundleGallery.vue";
import MessageForwardedBundleGalleryTile from "./MessageForwardedBundleGalleryTile.vue";
import MessageForwardedBundleItems from "./MessageForwardedBundleItems.vue";
import {
  MessageForwardedBundleItem,
  MessageForwardedBundleItemContent,
} from "./message-forwarded-bundle-parts";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

function lines(count: number, text: (index: number) => string = (index) => `Message ${index}`) {
  return Array.from({ length: count }, (_, index) =>
    h(
      MessageForwardedBundleItem,
      { key: index },
      {
        default: () => h(MessageForwardedBundleItemContent, null, () => text(index)),
      },
    ),
  );
}

describe("MessageForwardedBundle folding in a browser", () => {
  it("folds long bundles, swaps expandedContent while open, and restores the slot when closed", async () => {
    mounted.push(
      mount(
        {
          setup: () => () =>
            h("div", { style: "width: 360px" }, [
              h(MessageForwardedBundle, null, {
                default: () => [
                  h(
                    MessageForwardedBundleItems,
                    { "data-testid": "bundle-items" },
                    { default: () => lines(9) },
                  ),
                  h(MessageForwardedBundleFooter, null, {
                    default: () =>
                      h(
                        MessageForwardedBundleFooterAction,
                        { expandedContent: "Expanded content" },
                        { default: () => "Show all 9 messages" },
                      ),
                  }),
                ],
              }),
            ]),
        },
        { attachTo: document.body },
      ),
    );

    const items = document.querySelector<HTMLElement>('[data-testid="bundle-items"]')!;
    const action = document.querySelector<HTMLButtonElement>(
      '[data-slot="message-forwarded-bundle-footer-action"]',
    )!;
    await vi.waitFor(() => {
      expect(items.hasAttribute("data-collapsed")).toBe(true);
      expect(Number.parseFloat(getComputedStyle(items).maxHeight)).toBeGreaterThan(0);
    });
    expect(action.getAttribute("aria-expanded")).toBe("false");
    expect(action.textContent).toBe("Show all 9 messages");

    await userEvent.click(action);
    await vi.waitFor(() => {
      expect(items.hasAttribute("data-collapsed")).toBe(false);
      expect(action.getAttribute("aria-expanded")).toBe("true");
      expect(action.textContent).toBe("Expanded content");
    });

    await userEvent.click(action);
    await vi.waitFor(() => {
      expect(items.hasAttribute("data-collapsed")).toBe(true);
      expect(action.textContent).toBe("Show all 9 messages");
    });
  });

  it("preserves consumer attributes, style and preventDefault handling", async () => {
    let clicks = 0;
    mounted.push(
      mount(
        {
          setup: () => () =>
            h("div", { style: "width: 360px" }, [
              h(MessageForwardedBundle, null, {
                default: () => [
                  h(
                    MessageForwardedBundleItems,
                    {
                      "data-testid": "bundle-items",
                      style: { color: "rgb(1, 2, 3)", maxHeight: "41px" },
                    },
                    { default: () => lines(9) },
                  ),
                  h(MessageForwardedBundleFooter, null, {
                    default: () =>
                      h(
                        MessageForwardedBundleFooterAction,
                        {
                          "aria-expanded": "mixed",
                          onClick: (event: MouseEvent) => {
                            clicks += 1;
                            event.preventDefault();
                          },
                        },
                        { default: () => "Review" },
                      ),
                  }),
                ],
              }),
            ]),
        },
        { attachTo: document.body },
      ),
    );

    const items = document.querySelector<HTMLElement>('[data-testid="bundle-items"]')!;
    const action = document.querySelector<HTMLButtonElement>(
      '[data-slot="message-forwarded-bundle-footer-action"]',
    )!;
    await vi.waitFor(() => expect(items.hasAttribute("data-collapsed")).toBe(true));
    expect(getComputedStyle(items).color).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(items).maxHeight).toBe("41px");
    expect(action.getAttribute("aria-expanded")).toBe("mixed");

    await userEvent.click(action);
    expect(clicks).toBe(1);
    await vi.waitFor(() => expect(items.hasAttribute("data-collapsed")).toBe(true));
  });

  it("re-measures when foldLineLimit changes and reopens the fold after a wider reflow", async () => {
    const limit = ref(4);
    const width = ref(220);
    const longText =
      "A forwarded message with enough detail to wrap across several lines, with additional words so every narrow line wraps predictably.";
    const Host = defineComponent({
      setup: () => () =>
        h("div", { style: { width: `${width.value}px` } }, [
          h(MessageForwardedBundle, null, {
            default: () => [
              h(
                MessageForwardedBundleItems,
                { "data-testid": "reflow-items", foldLineLimit: limit.value },
                { default: () => lines(3, () => longText) },
              ),
              h(MessageForwardedBundleFooter, null, {
                default: () =>
                  h(MessageForwardedBundleFooterAction, null, {
                    default: () => "Show more",
                  }),
              }),
            ],
          }),
        ]),
    });
    mounted.push(mount(Host, { attachTo: document.body }));

    const items = () => document.querySelector<HTMLElement>('[data-testid="reflow-items"]')!;
    await vi.waitFor(() => expect(items().hasAttribute("data-collapsed")).toBe(true));

    limit.value = 8;
    width.value = 900;
    await nextTick();
    await vi.waitFor(() => expect(items().hasAttribute("data-collapsed")).toBe(false));

    limit.value = 2;
    await nextTick();
    await vi.waitFor(() => expect(items().hasAttribute("data-collapsed")).toBe(true));

    limit.value = 8;
    width.value = 160;
    await nextTick();
    await vi.waitFor(() => expect(items().hasAttribute("data-collapsed")).toBe(true));

    width.value = 900;
    await nextTick();
    await vi.waitFor(() => expect(items().hasAttribute("data-collapsed")).toBe(false));
  });

  it("leaves disconnected controlled folds unmeasured", () => {
    mounted.push(
      mount(MessageForwardedBundleItems, {
        attachTo: document.body,
        props: { collapsed: true },
        attrs: { "data-testid": "controlled-items" },
      }),
    );
    const items = document.querySelector<HTMLElement>('[data-testid="controlled-items"]')!;
    expect(items.hasAttribute("data-collapsed")).toBe(true);
    expect(getComputedStyle(items).maxHeight).toBe("160px");
  });
});

describe("MessageForwardedBundleGallery in a browser", () => {
  it("re-chunks a dynamic slot when attachments change", async () => {
    const images = ref([1, 2, 3, 4]);
    const Host = defineComponent({
      setup: () => () =>
        h("div", { style: "width: 360px" }, [
          h(MessageForwardedBundleGallery, null, {
            default: () =>
              images.value.map((image) =>
                h(MessageForwardedBundleGalleryTile, { key: image }, () => h("span", null, image)),
              ),
          }),
        ]),
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    expect(wrapper.findAll('[data-slot="message-forwarded-bundle-gallery-row"]')).toHaveLength(2);

    images.value = [1, 2, 3];
    await nextTick();
    expect(wrapper.findAll('[data-slot="message-forwarded-bundle-gallery-row"]')).toHaveLength(1);

    images.value = [1, 2, 3, 4, 5];
    await nextTick();
    expect(wrapper.findAll('[data-slot="message-forwarded-bundle-gallery-row"]')).toHaveLength(2);
  });
});
