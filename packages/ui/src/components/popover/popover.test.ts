import { flushPromises, mount } from "@vue/test-utils";
import { nextTick, ref } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import { PopoverDescription, PopoverHeader, PopoverSeparator } from "./parts";
import { Popover } from "./Popover";
import PopoverActions from "./PopoverActions.vue";
import PopoverArrow from "./PopoverArrow.vue";
import PopoverBody from "./PopoverBody.vue";
import PopoverClose from "./PopoverClose.vue";
import PopoverContent from "./PopoverContent.vue";
import PopoverTitle from "./PopoverTitle.vue";
import PopoverTrigger from "./PopoverTrigger.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

function mountPopover(props: Record<string, unknown> = {}) {
  const size = (props.size as "default" | "item" | undefined) ?? "default";
  return mount(Popover, {
    attachTo: document.body,
    props: { defaultOpen: true, ...props },
    slots: {
      default: () =>
        h("div", { style: "display:flex" }, [
          h(PopoverTrigger, {}, { default: () => "Open" }),
          h(
            PopoverContent,
            { size },
            {
              default: () => [
                h(
                  PopoverHeader,
                  {},
                  { default: () => h(PopoverTitle, {}, { default: () => "Rename" }) },
                ),
                h(
                  PopoverBody,
                  {},
                  {
                    default: () => [
                      h(PopoverDescription, {}, { default: () => "Choose a new name." }),
                      h(PopoverSeparator),
                    ],
                  },
                ),
                h(PopoverActions, {}, { default: () => "Save" }),
              ],
            },
          ),
        ]),
    },
  });
}

describe("Popover", () => {
  it("renders portalled content with the default frame", async () => {
    const wrapper = mountPopover();
    await nextTick();
    await nextTick();

    const content = document.body.querySelector("[data-slot=popover-content]");
    expect(content).not.toBeNull();
    expect(content?.textContent).toContain("Rename");
    expect(content?.className).toContain("rounded-container");
    expect(content?.getAttribute("data-size")).toBe("default");
    expect(document.body.querySelector("[data-slot=popover-arrow]")).toBeNull();
    wrapper.unmount();
  });

  it("supports the item size", async () => {
    const wrapper = mountPopover({ size: "item" });
    await nextTick();
    await nextTick();

    const content = document.body.querySelector("[data-slot=popover-content]");
    expect(content?.getAttribute("data-size")).toBe("item");
    expect(content?.className).toContain("w-[400px]");
    wrapper.unmount();
  });

  it("renders a separator with the separator role", async () => {
    const wrapper = mountPopover();
    await nextTick();
    await nextTick();

    expect(document.body.querySelector("[role=separator]")).not.toBeNull();
    wrapper.unmount();
  });

  it("lets caller attributes override part defaults and keeps content styles on the popup", async () => {
    const wrapper = mount(Popover, {
      attachTo: document.body,
      props: { defaultOpen: true },
      slots: {
        default: () => [
          h(PopoverTrigger, { "data-slot": "custom-trigger" }, { default: () => "Open" }),
          h(
            PopoverContent,
            {
              size: "default",
              style: { color: "red" },
              "data-slot": "custom-content",
              "data-size": "compact",
            },
            {
              default: () => [
                h(
                  PopoverBody,
                  { "data-slot": "custom-body" },
                  {
                    default: () => [
                      h(PopoverTitle, { "data-slot": "custom-title" }, { default: () => "Title" }),
                      h(PopoverSeparator, {
                        role: "presentation",
                        "aria-orientation": "vertical",
                        "data-slot": "custom-separator",
                      }),
                    ],
                  },
                ),
                h(PopoverActions, { "data-slot": "custom-actions" }, { default: () => "Save" }),
                h(
                  PopoverClose,
                  { "data-slot": "custom-close", "aria-label": "Close" },
                  { default: () => "Close" },
                ),
                h(PopoverArrow, {
                  width: 12,
                  height: 10,
                  "data-dir": "rtl",
                  "data-slot": "custom-arrow",
                }),
              ],
            },
          ),
        ],
      },
    });
    await nextTick();
    await nextTick();

    expect(document.querySelector("[data-slot=custom-trigger]")).not.toBeNull();
    const positioner = document.querySelector<HTMLElement>("[data-slot=popover-positioner]");
    const content = document.querySelector<HTMLElement>("[data-slot=custom-content]");
    expect(positioner).not.toBeNull();
    expect(content?.style.color).toBe("red");
    expect(content?.getAttribute("data-size")).toBe("compact");
    expect(document.querySelector("[data-slot=custom-body]")).not.toBeNull();
    expect(document.querySelector("[data-slot=custom-title]")).not.toBeNull();
    expect(document.querySelector("[data-slot=custom-actions]")).not.toBeNull();
    expect(document.querySelector("[data-slot=custom-close]")).not.toBeNull();
    expect(
      document.querySelector("[data-slot=custom-separator]")?.getAttribute("aria-orientation"),
    ).toBe("vertical");
    const separator = document.querySelector("[data-slot=custom-separator]");
    expect(separator?.getAttribute("role")).toBe("presentation");

    const arrow = document.querySelector<HTMLElement>("[data-slot=custom-arrow]");
    expect(arrow?.tagName.toLowerCase()).toBe("div");
    expect(arrow?.getAttribute("width")).toBe("12");
    expect(arrow?.getAttribute("height")).toBe("10");
    expect(arrow?.getAttribute("data-dir")).toBe("rtl");
    expect(arrow?.getAttribute("class")).toContain("rotate-45");
    expect(arrow?.getAttribute("class")).toContain("border-line-seam");
    expect(arrow?.querySelector("path")).toBeNull();
    wrapper.unmount();
  });

  it("reports each auto-focus callback once", async () => {
    const open = ref(true);
    const onOpenAutoFocus = vi.fn();
    const onCloseAutoFocus = vi.fn();
    const wrapper = mount({
      components: { Popover, PopoverTrigger, PopoverContent },
      template: `
        <Popover v-model:open="open">
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent
            :on-open-auto-focus="onOpenAutoFocus"
            :on-close-auto-focus="onCloseAutoFocus"
          >
            <button>Inside</button>
          </PopoverContent>
        </Popover>
      `,
      setup: () => ({ open, onOpenAutoFocus, onCloseAutoFocus }),
    });
    await nextTick();
    await nextTick();
    expect(onOpenAutoFocus).toHaveBeenCalledTimes(1);

    open.value = false;
    await flushPromises();
    await nextTick();
    expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("focuses a custom initial target and suppresses trigger refocus", async () => {
    const open = ref(true);
    const second = ref<HTMLElement | null>(null);
    const wrapper = mount({
      components: { Popover, PopoverTrigger, PopoverContent },
      template: `
        <Popover v-model:open="open">
          <PopoverTrigger id="focus-trigger">Open</PopoverTrigger>
          <PopoverContent :initial-focus="() => second" :final-focus="false">
            <button id="first">First</button>
            <button id="second" ref="second">Second</button>
          </PopoverContent>
        </Popover>
      `,
      setup() {
        return { open, second };
      },
    });
    await nextTick();
    await nextTick();
    await nextTick();
    expect(document.activeElement?.id).toBe("second");

    open.value = false;
    await nextTick();
    await nextTick();
    expect(document.activeElement?.id).not.toBe("focus-trigger");
    wrapper.unmount();
  });
});
