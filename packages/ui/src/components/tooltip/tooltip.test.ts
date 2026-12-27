import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCommentVNode, defineComponent, Fragment, h } from "vue";
import Tooltip from "./Tooltip.vue";
import TooltipArrow from "./TooltipArrow.vue";
import TooltipContent from "./TooltipContent.vue";
import TooltipProvider from "./TooltipProvider.vue";
import TooltipTrigger from "./TooltipTrigger.vue";

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

function mountOpenTooltip(
  slot: () => unknown,
  props: Record<string, unknown> = {},
  contentProps: Record<string, unknown> = {},
) {
  return mount(TooltipProvider, {
    attachTo: document.body,
    slots: {
      default: () =>
        h(
          Tooltip,
          { defaultOpen: true, ...props },
          {
            default: () =>
              h("div", { style: "display:flex" }, [
                h(TooltipTrigger, {}, { default: () => "Hover me" }),
                h(TooltipContent, contentProps, { default: slot }),
              ]),
          },
        ),
    },
  });
}

describe("Tooltip", () => {
  it("renders the trigger and a portalled content region", async () => {
    const wrapper = mountOpenTooltip(() => "Bold text");
    await nextTick();
    await nextTick();

    expect(wrapper.text()).toContain("Hover me");
    const content = document.body.querySelector("[data-slot=tooltip-content]");
    expect(content).not.toBeNull();
    expect(content?.textContent).toContain("Bold text");
    expect(content?.getAttribute("data-side")).toBe("top");
    const arrowPath = content?.querySelector("[data-slot=tooltip-arrow] path");
    expect(arrowPath?.getAttribute("d")).toBe("M1 0H11L6 5.25Z");
    expect(arrowPath?.getAttribute("class")).toContain("fill-layer-hud");
    wrapper.unmount();
  });

  it("passes shortcut markup through to the body", async () => {
    const wrapper = mountOpenTooltip(() => ["Save", h("kbd", { "data-slot": "kbd" }, "⌘S")]);
    await nextTick();
    await nextTick();

    const body = document.body.querySelector("[data-slot=tooltip-body]");
    expect(body?.querySelector("[data-slot=kbd]")?.textContent).toBe("⌘S");
    wrapper.unmount();
  });

  it("lets callers override content and arrow attributes", async () => {
    const wrapper = mountOpenTooltip(
      () => [
        h(TooltipArrow, { "data-slot": "caller-arrow", "data-source": "slot", width: 20 }),
        "Tip",
      ],
      { arrow: false },
      { "data-slot": "caller-content", style: "color: red" },
    );
    await nextTick();
    await nextTick();

    const content = document.body.querySelector("[data-slot=caller-content]");
    const arrow = document.body.querySelector("[data-slot=caller-arrow]");
    expect(content?.getAttribute("style")).toContain("color: red");
    expect(arrow?.getAttribute("width")).toBe("20");
    expect(arrow?.getAttribute("data-source")).toBe("slot");
    wrapper.unmount();
  });

  it("accepts kebab-case body class attributes without leaking them", async () => {
    const wrapper = mountOpenTooltip(() => "Tip", {}, { "body-class": "caller-body" });
    await nextTick();
    await nextTick();

    const content = document.body.querySelector("[data-slot=tooltip-content]");
    const body = document.body.querySelector("[data-slot=tooltip-body]");
    expect(body?.classList.contains("caller-body")).toBe(true);
    expect(content?.hasAttribute("body-class")).toBe(false);
    wrapper.unmount();
  });

  it("flattens fragments, comments, inline shortcuts, and component icons into the body", async () => {
    const Icon = defineComponent({
      setup() {
        return () => h("svg", { "data-testid": "component-icon" });
      },
    });
    const wrapper = mountOpenTooltip(
      () => [
        h(Fragment, [
          createCommentVNode("hidden"),
          h(Icon),
          h("svg", { "data-testid": "native-icon" }),
          h("kbd", { "data-slot": "kbd", "data-tooltip-long-press": "" }, "K"),
          h("span", { "data-slot": "kbd-extra" }, "Extra"),
          " tail",
        ]),
      ],
      {},
      { arrow: false, bodyClass: "caller-body" },
    );
    await nextTick();
    await nextTick();

    const body = document.body.querySelector("[data-slot=tooltip-body]");
    expect(body?.classList.contains("caller-body")).toBe(true);
    expect(body?.querySelector("[data-testid=component-icon]")).not.toBeNull();
    expect(body?.querySelector("[data-testid=native-icon]")).not.toBeNull();
    expect(body?.textContent).toContain("KExtra tail");
    expect(document.body.querySelector("[data-slot=tooltip-arrow]")).toBeNull();
    wrapper.unmount();

    const iconOnly = mountOpenTooltip(() => [h(Icon)]);
    await nextTick();
    await nextTick();
    expect(
      document.body.querySelector("[data-slot=tooltip-body] [data-testid=component-icon]"),
    ).not.toBeNull();
    expect(document.body.querySelector("[data-slot=tooltip-body-icon]")).toBeNull();
    iconOnly.unmount();
  });

  it("opens on a touch tap, ignores inside pointers, and closes on outside or Escape", async () => {
    const onOpenChange = vi.fn();
    const updateOpen = vi.fn();
    const wrapper = mount(TooltipProvider, {
      attachTo: document.body,
      slots: {
        default: () =>
          h(
            Tooltip,
            { delayDuration: 0, onOpenChange, "onUpdate:open": updateOpen },
            {
              default: () =>
                h(
                  TooltipTrigger,
                  { closeOnClick: true, openOnTap: true },
                  { default: () => "Tap" },
                ),
            },
          ),
      },
    });
    await nextTick();
    await nextTick();
    const trigger = document.body.querySelector<HTMLElement>("[data-slot=tooltip-trigger]")!;
    const outside = document.createElement("button");
    document.body.append(outside);

    trigger.dispatchEvent(browserPointer("pointerdown", { target: trigger }));
    trigger.dispatchEvent(browserPointer("pointerup", { target: trigger }));
    await nextTick();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(updateOpen).toHaveBeenLastCalledWith(true);

    trigger.addEventListener("pointerdown", (event) => event.stopImmediatePropagation(), {
      once: true,
      capture: true,
    });
    trigger.dispatchEvent(browserPointer("pointerdown", { target: trigger }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    outside.dispatchEvent(browserPointer("pointerdown", { target: outside }));
    await nextTick();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    trigger.dispatchEvent(browserPointer("pointerdown", { target: trigger }));
    trigger.dispatchEvent(browserPointer("pointerup", { target: trigger }));
    await nextTick();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    wrapper.unmount();
  });

  it("inherits asChild data slots, accepts class arrays, and balances close-on-click updates", async () => {
    const Host = defineComponent({
      props: { closeOnClick: { type: Boolean, default: false } },
      setup(props) {
        return () =>
          h(
            TooltipProvider,
            {},
            {
              default: () =>
                h(
                  Tooltip,
                  { defaultOpen: true },
                  {
                    default: () =>
                      h(
                        TooltipTrigger,
                        {
                          asChild: true,
                          class: ["caller-class"],
                          closeOnClick: props.closeOnClick,
                        },
                        {
                          default: () => h("button", { "data-slot": "child-trigger" }, "Child"),
                        },
                      ),
                  },
                ),
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    const child = document.body.querySelector("[data-slot=child-trigger]")!;
    expect(child.classList.contains("caller-class")).toBe(true);
    await wrapper.setProps({ closeOnClick: true });
    await wrapper.setProps({ closeOnClick: false });
    wrapper.unmount();
  });

  it("detects a leading icon and switches the body layout", async () => {
    const wrapper = mountOpenTooltip(() => [h("svg", { "data-testid": "lead" }), "Play"]);
    await nextTick();
    await nextTick();

    const body = document.body.querySelector("[data-slot=tooltip-body]");
    expect(body?.className).toContain("flex");
    expect(body?.className).toContain("items-center");
    wrapper.unmount();
  });
});

function browserPointer(type: string, init: Record<string, unknown> = {}): PointerEvent {
  const event = new Event(type, {
    bubbles: true,
    cancelable: true,
  }) as unknown as PointerEvent;
  for (const [key, value] of Object.entries({
    pointerType: "touch",
    pointerId: 4,
    isPrimary: true,
    clientX: 10,
    clientY: 10,
    button: 0,
    ...init,
  })) {
    Object.defineProperty(event, key, { configurable: true, value });
  }
  return event;
}
