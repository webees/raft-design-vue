import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import MessageItem from "./MessageItem.vue";
import MessageItemToolbar from "./MessageItemToolbar.vue";
import {
  MessageItemBody,
  MessageItemContent,
  MessageItemFooter,
  MessageItemSender,
  MessageItemTime,
  MessageItemToolbarButton,
  MessageItemTrailing,
} from "./message-item-parts";
import { MessageItemBadgeSeparator } from "./message-footer-parts";
import { MessageReferenceReadMark } from "./message-reference-parts";
import { MessageReactionChip, MessageReactionCount } from "./message-reaction-parts";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const testId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;

describe("MessageItem labels and rendering in a browser", () => {
  it("tracks sender and time registrations, removing generated naming when they leave", async () => {
    const showSender = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            MessageItem,
            { "data-testid": "row" },
            {
              default: () => [
                showSender.value
                  ? h(MessageItemSender, { "data-testid": "sender" }, () => "Ada")
                  : null,
                h(MessageItemTime, { "data-testid": "time" }, () => "10:30"),
              ],
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    const row = testId("row");
    const sender = testId("sender");
    const time = testId("time");

    await vi.waitFor(() => expect(row.getAttribute("role")).toBe("article"));
    expect(row.getAttribute("aria-labelledby")).toBe(`${sender.id} ${time.id}`);

    showSender.value = false;
    await nextTick();
    expect(row.getAttribute("role")).toBe("article");
    expect(row.getAttribute("aria-labelledby")).toBe(time.id);

    const wrapper2 = mount(MessageItem, {
      attachTo: document.body,
      slots: {
        default: () => h(MessageItemTime, { "data-testid": "only-time" }, () => "11:00"),
      },
    });
    mounted.push(wrapper2);
    const onlyTime = wrapper2.element as HTMLElement;
    await vi.waitFor(() => expect(onlyTime.getAttribute("role")).toBe("article"));
    mounted.pop();
    wrapper2.unmount();
    expect(onlyTime.getAttribute("role")).toBeNull();
    expect(onlyTime.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("preserves consumer naming supplied through an as-child element, including reactive changes", async () => {
    const ariaLabel = ref<string | undefined>();
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            MessageItem,
            { asChild: true, "data-testid": "as-child-row" },
            {
              default: () =>
                h(
                  "article",
                  {
                    role: "note",
                    "aria-label": ariaLabel.value,
                    "data-testid": "as-child-row",
                  },
                  [
                    h(MessageItemSender, null, () => "Ada"),
                    h(MessageItemTime, null, () => "10:30"),
                  ],
                ),
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    const row = testId("as-child-row");
    await vi.waitFor(() => expect(row.getAttribute("aria-labelledby")).not.toBeNull());
    expect(row.getAttribute("role")).toBe("note");

    ariaLabel.value = "Custom row name";
    await nextTick();
    await vi.waitFor(() => {
      expect(row.getAttribute("aria-label")).toBe("Custom row name");
      expect(row.hasAttribute("aria-labelledby")).toBe(false);
    });

    ariaLabel.value = undefined;
    await nextTick();
    await vi.waitFor(() => expect(row.getAttribute("aria-labelledby")).not.toBeNull());
  });

  it("preserves presentational roles supplied by an as-child element", async () => {
    const wrapper = mount(MessageItem, {
      attachTo: document.body,
      props: { asChild: true },
      slots: {
        default: () =>
          h("section", { role: "presentation", "data-testid": "presentational-row" }, [
            h(MessageItemSender, null, () => "Ada"),
            h(MessageItemTime, null, () => "10:30"),
          ]),
      },
    });
    mounted.push(wrapper);
    const row = testId("presentational-row");
    expect(row.getAttribute("role")).toBe("presentation");
    expect(row.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("restamps the trailing slot when the body's last block changes without resizing", async () => {
    const block = ref<"p" | "pre">("p");
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            "div",
            { style: "width:420px" },
            h(MessageItem, null, {
              default: () =>
                h(MessageItemContent, null, {
                  default: () =>
                    h(
                      MessageItemBody,
                      { "data-testid": "body" },
                      {
                        default: () => [
                          h(
                            block.value,
                            { style: "margin:0", "data-testid": "text" },
                            "The final block",
                          ),
                          h(MessageItemTrailing, { "data-testid": "trailing" }, () => "tail"),
                        ],
                      },
                    ),
                }),
            }),
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    const body = testId("body");
    await vi.waitFor(() => expect(body.dataset.trailing).toBe("line"));
    expect(testId("text").hasAttribute("data-trailing-line")).toBe(true);

    block.value = "pre";
    await nextTick();
    await vi.waitFor(() => expect(body.dataset.trailing).toBe("block"));
    expect(testId("text").hasAttribute("data-trailing-line")).toBe(false);
  });

  it("measures toolbar width while hovered or focused and removes it after leaving", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", { style: "width:520px;padding:40px" }, [
            h(
              MessageItem,
              { "data-testid": "toolbar-row" },
              {
                default: () => [
                  h(MessageItemContent, null, {
                    default: () => h(MessageItemBody, null, () => "Message body"),
                  }),
                  h(
                    MessageItemToolbar,
                    { "data-testid": "toolbar" },
                    {
                      default: () => [
                        h(
                          MessageItemToolbarButton,
                          { ariaLabel: "Like", tooltip: false },
                          () => "L",
                        ),
                        h(
                          MessageItemToolbarButton,
                          { ariaLabel: "Reply", tooltip: false },
                          () => "R",
                        ),
                      ],
                    },
                  ),
                ],
              },
            ),
            h("div", { "data-testid": "outside", style: "height:80px" }, "Outside"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    const row = testId("toolbar-row");
    const toolbar = testId("toolbar");
    const leaves = vi.fn();
    row.addEventListener("pointerleave", leaves);
    expect(row.style.getPropertyValue("--mi-toolbar-width")).toBe("164px");

    await userEvent.hover(row);
    await vi.waitFor(() =>
      expect(row.style.getPropertyValue("--mi-toolbar-width")).toBe(`${toolbar.offsetWidth}px`),
    );

    await userEvent.hover(testId("outside"));
    expect(leaves).toHaveBeenCalled();
    expect(row.matches(":focus-within")).toBe(false);
    expect(row.querySelector("[data-popup-open]")).toBeNull();
    const measured = row.style.getPropertyValue("--mi-toolbar-width");
    expect(measured).toBe(`${toolbar.offsetWidth}px`);

    const firstButton = toolbar.querySelector<HTMLButtonElement>("button")!;
    firstButton.focus();
    await vi.waitFor(() =>
      expect(row.style.getPropertyValue("--mi-toolbar-width")).toBe(`${toolbar.offsetWidth}px`),
    );
    firstButton.blur();
    await vi.waitFor(() => expect(row.style.getPropertyValue("--mi-toolbar-width")).toBe(measured));
  });

  it("allows presentation attribute overrides on footer separators", () => {
    const separator = mount(MessageItemFooter, {
      slots: {
        default: () =>
          h(MessageItemBadgeSeparator, {
            "aria-hidden": "false",
            "data-slot": "custom-separator",
          }),
      },
    });
    mounted.push(separator);
    const node = separator.find("[data-slot='custom-separator']");
    expect(node.attributes("aria-hidden")).toBe("false");
  });

  it("lets caller data attributes override inactive root and toolbar states", () => {
    const wrapper = mount(MessageItem, {
      attrs: {
        "data-compact": "caller",
        "data-located": "caller",
      },
      slots: {
        default: () =>
          h(
            MessageItemToolbarButton,
            {
              active: false,
              "data-active": "caller",
              "data-slot": "toolbar-action",
              tooltip: false,
            },
            () => "Act",
          ),
      },
    });
    mounted.push(wrapper);
    expect(wrapper.attributes()).toMatchObject({
      "data-compact": "caller",
      "data-located": "caller",
    });
    expect(wrapper.find("[data-slot='toolbar-action']").attributes("data-active")).toBe("caller");
  });

  it("draws the reference read mark as a check with spoken text and no status light", () => {
    const wrapper = mount(MessageReferenceReadMark, {
      attachTo: document.body,
      attrs: { "data-testid": "read-mark" },
      slots: { default: () => "Read" },
    });
    mounted.push(wrapper);
    const mark = testId("read-mark");
    const check = mark.querySelector("svg")!;
    expect(mark.querySelector("[data-slot='status']")).toBeNull();
    expect(check.getAttribute("aria-hidden")).toBe("true");
    expect(check.getAttribute("stroke-width")).toBe("2.5");
    expect(mark.textContent).toBe("Read");
    expect(mark.querySelector("span")?.classList.contains("sr-only")).toBe(true);
    expect(mark.getBoundingClientRect().width).toBeGreaterThan(0);

    const unlabeled = mount(MessageReferenceReadMark, {
      attachTo: document.body,
      attrs: { "aria-label": "Read", "data-testid": "labeled-mark", role: "img" },
    });
    mounted.push(unlabeled);
    const labeled = testId("labeled-mark");
    expect(labeled.textContent).toBe("");
    expect(labeled.querySelector("span")).toBeNull();
  });

  it("animates numeric reaction counts but not arbitrary children or the first number after them", async () => {
    const animate = vi.spyOn(HTMLElement.prototype, "animate");
    const numeric = ref(2);
    const NumericHost = defineComponent({
      setup() {
        return () =>
          h(MessageReactionCount, { "data-testid": "numeric-count" }, () => numeric.value);
      },
    });
    const numericWrapper = mount(NumericHost, { attachTo: document.body });
    mounted.push(numericWrapper);
    expect(animate).not.toHaveBeenCalled();

    numeric.value = 3;
    await nextTick();
    await vi.waitFor(() => expect(animate).toHaveBeenCalledTimes(1));
    numeric.value = 3;
    await nextTick();
    expect(animate).toHaveBeenCalledTimes(1);
    numeric.value = 8;
    await nextTick();
    await vi.waitFor(() => expect(animate).toHaveBeenCalledTimes(2));
    numericWrapper.unmount();
    mounted.pop();

    animate.mockClear();
    const rich = ref(true);
    const value = ref("99+");
    const RichHost = defineComponent({
      setup() {
        return () =>
          h(
            MessageReactionCount,
            { "data-testid": "rich-count" },
            { default: () => (rich.value ? h("b", null, value.value) : 101) },
          );
      },
    });
    const richWrapper = mount(RichHost, { attachTo: document.body });
    mounted.push(richWrapper);
    value.value = "100+";
    await nextTick();
    rich.value = false;
    await nextTick();
    expect(animate).not.toHaveBeenCalled();
    rich.value = true;
    value.value = "50";
    await nextTick();
    rich.value = false;
    await nextTick();
    expect(animate).not.toHaveBeenCalled();
    animate.mockRestore();
  });

  it("toggles a reaction chip with the keyboard", async () => {
    const wrapper = mount(MessageReactionChip, {
      attachTo: document.body,
      attrs: { "data-testid": "reaction-chip" },
      slots: { default: () => "👍 2" },
    });
    mounted.push(wrapper);
    const chip = testId("reaction-chip");
    chip.focus();
    expect(chip.tabIndex).toBe(0);
    await userEvent.keyboard(" ");
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    await userEvent.keyboard("{Enter}");
    expect(chip.getAttribute("aria-pressed")).toBe("false");
  });
});
