import { mount } from "@vue/test-utils";
import { PopoverClose } from "reka-ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick, ref } from "vue";

import { PortalContainerProvider } from "../../lib/portal-container";
import CoachMark from "./CoachMark.vue";
import CoachMarkContent from "./CoachMarkContent.vue";
import CoachMarkCount from "./CoachMarkCount.vue";
import CoachMarkNext from "./CoachMarkNext.vue";

const anchors: HTMLElement[] = [];

function anchor() {
  const element = document.createElement("button");
  document.body.appendChild(element);
  anchors.push(element);
  return element;
}

afterEach(() => {
  for (const element of anchors.splice(0)) element.remove();
  document.body.innerHTML = "";
});

describe("CoachMark", () => {
  it("holds the Located wash for the stop and restores it on teardown", async () => {
    const target = anchor();
    target.setAttribute("data-located", "flash");
    const wrapper = mount(CoachMark, {
      props: { anchor: target },
      slots: { default: () => "Tour" },
      attachTo: document.body,
    });
    await nextTick();
    expect(target.getAttribute("data-located")).toBe("held");
    wrapper.unmount();
    expect(target.getAttribute("data-located")).toBe("flash");
  });

  it("marks the content slot inside the provider", async () => {
    const wrapper = mount(CoachMark, {
      props: { anchor: anchor() },
      slots: { default: () => h(CoachMarkContent, null, () => "Body") },
      attachTo: document.body,
    });
    await nextTick();
    expect(document.querySelector("[data-slot=coach-mark-content]")?.textContent).toContain("Body");
    wrapper.unmount();
  });

  it("portals its bubble into the provided container and target document", async () => {
    const target = anchor();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            PortalContainerProvider,
            { container },
            {
              default: () =>
                h(
                  CoachMark,
                  { anchor: target },
                  {
                    default: () => h(CoachMarkContent, null, () => "Body"),
                  },
                ),
            },
          ),
      }),
      { attachTo: document.body },
    );
    await nextTick();
    expect(container.querySelector("[data-slot=coach-mark-content]")).not.toBeNull();
    wrapper.unmount();
  });

  it("dismisses on Escape inside the bubble while leaving outside Escape to the page", async () => {
    const onDismiss = vi.fn();
    const target = anchor();
    const editor = document.createElement("input");
    document.body.appendChild(editor);
    const wrapper = mount(CoachMark, {
      props: { anchor: target, onDismiss },
      slots: {
        default: () => h(CoachMarkContent, null, () => h(CoachMarkNext, null, () => "Next")),
      },
      attachTo: document.body,
    });
    await nextTick();
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const next = document.querySelector<HTMLElement>("[data-slot=coach-mark-next]");
    expect(next).not.toBeNull();
    expect(document.activeElement).toBe(next);

    editor.focus();
    await nextTick();
    expect(onDismiss).not.toHaveBeenCalled();
    const outside = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    editor.dispatchEvent(outside);
    await nextTick();
    expect(outside.defaultPrevented).toBe(false);
    expect(onDismiss).not.toHaveBeenCalled();

    next?.focus();
    const inside = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    next?.dispatchEvent(inside);
    await nextTick();
    expect(inside.defaultPrevented).toBe(true);
    expect(onDismiss).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it("tracks a reactive anchor and dismisses when the popover closes itself", async () => {
    const onDismiss = vi.fn();
    const first = anchor();
    const second = anchor();
    const anchorRef = ref(first);
    const wrapper = mount(CoachMark, {
      props: { anchor: anchorRef, onDismiss },
      slots: {
        default: () =>
          h(CoachMarkContent, null, () => h(PopoverClose, {}, { default: () => "Close" })),
      },
      attachTo: document.body,
    });
    await nextTick();
    expect(first.getAttribute("data-located")).toBe("held");
    expect(second.hasAttribute("data-located")).toBe(false);

    anchorRef.value = second;
    await nextTick();
    expect(first.hasAttribute("data-located")).toBe(false);
    expect(second.getAttribute("data-located")).toBe("held");

    const close = document.querySelector<HTMLButtonElement>(
      "[data-slot=coach-mark-content] button",
    );
    expect(close).not.toBeNull();
    close?.click();
    await nextTick();
    expect(onDismiss).toHaveBeenCalledOnce();
    wrapper.unmount();
    expect(second.hasAttribute("data-located")).toBe(false);
  });

  it("renders the stop count from its children", () => {
    const wrapper = mount(CoachMarkCount, {
      attrs: { "data-slot": "custom-count" },
      props: { class: "font-sans" },
      slots: { default: "2 of 6" },
    });
    expect(wrapper.text()).toBe("2 of 6");
    expect(wrapper.classes()).toContain("me-auto");
    expect(wrapper.classes()).toContain("font-sans");
    expect(wrapper.classes()).not.toContain("font-mono");
    expect(wrapper.attributes("data-slot")).toBe("custom-count");
  });
});
