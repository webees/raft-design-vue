import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import Drawer from "./Drawer.vue";
import DrawerBody from "./DrawerBody.vue";
import DrawerClose from "./DrawerClose.vue";
import DrawerContent from "./DrawerContent.vue";
import DrawerActions from "./DrawerActions.vue";
import DrawerOverlay from "./DrawerOverlay.vue";
import { DrawerTitle } from "./parts";

function mountClose(props: Record<string, unknown> = {}) {
  return mount(Drawer, {
    props: { open: true },
    slots: { default: () => h(DrawerClose, props) },
  });
}

describe("DrawerClose", () => {
  it("uses the large icon control with the bar-button override by default", () => {
    const wrapper = mountClose();
    const button = wrapper.get('[data-slot="drawer-close"]');

    expect(button.element.tagName).toBe("BUTTON");
    expect(button.attributes("aria-label")).toBe("Close");
    expect(button.classes()).toContain("shrink-0");
    expect(button.classes()).toContain("size-(--bar-button-size)");
    expect(button.classes()).not.toContain("size-control");
    expect(button.classes()).not.toContain("size-8");
    expect(button.get("svg").classes()).toContain("size-(--bar-icon-size)");
  });

  it("drops the default bar-button frame when a size is provided", () => {
    const wrapper = mountClose({ size: "icon-sm" });

    expect(wrapper.get("button").classes()).toContain("size-row-action");
  });

  it("keeps caller class and slot overrides on the asChild branch", () => {
    const wrapper = mount(Drawer, {
      props: { open: true },
      slots: {
        default: () =>
          h(
            DrawerClose,
            {
              asChild: true,
              ariaLabel: "Dismiss",
              class: "caller-close",
              "data-slot": "caller-close-slot",
            },
            { default: () => h("span", "Close") },
          ),
      },
    });
    const close = wrapper.get("[data-slot=caller-close-slot]");
    expect(close.classes()).toContain("caller-close");
    expect(close.attributes("aria-label")).toBe("Dismiss");
    wrapper.unmount();
  });
});

describe("Drawer attribute overrides", () => {
  it("preserves caller slots and stacked state on DrawerActions", () => {
    const wrapper = mount(Drawer, {
      props: { open: true, swipeDirection: "left" },
      slots: {
        default: () =>
          h(DrawerActions, {
            "data-slot": "caller-actions",
            "data-stacked": "caller-stacked",
          }),
      },
    });
    const actions = wrapper.get("[data-slot=caller-actions]");
    expect(actions.attributes("data-stacked")).toBe("caller-stacked");
    wrapper.unmount();
  });

  it("preserves caller slots and body hooks on DrawerBody", () => {
    const wrapper = mount(Drawer, {
      props: { open: true },
      slots: {
        default: () =>
          h(DrawerBody, {
            "data-slot": "caller-body",
            "data-body-hook": "yes",
          }),
      },
    });
    const body = wrapper.get("[data-slot=caller-body]");
    expect(body.attributes("data-body-hook")).toBe("yes");
    wrapper.unmount();
  });

  it("preserves caller slots on DrawerOverlay", async () => {
    const wrapper = mount(Drawer, {
      props: { open: true },
      slots: {
        default: () => [
          h(DrawerOverlay, { "data-slot": "caller-overlay" }),
          h(DrawerContent, null, { default: () => h(DrawerTitle, null, () => "Details") }),
        ],
      },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(document.querySelector("[data-slot=caller-overlay]")).not.toBeNull();
    wrapper.unmount();
  });
});

describe("DrawerBody", () => {
  it("uses the upstream unstableScrollArea prop for horizontal drawers", async () => {
    const wrapper = mount(
      {
        components: { Drawer, DrawerContent, DrawerBody, DrawerTitle },
        template: `
          <Drawer :open="true" swipe-direction="right">
            <DrawerContent>
              <DrawerTitle>Details</DrawerTitle>
              <DrawerBody :unstable-scroll-area="true">Body</DrawerBody>
            </DrawerContent>
          </Drawer>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();

    expect(document.querySelector("[data-slot=drawer-body-frame]")).not.toBeNull();
    wrapper.unmount();
  });
});

describe("DrawerContent", () => {
  it("forwards portalProps to a chosen target", async () => {
    const target = document.createElement("div");
    target.id = "drawer-target";
    document.body.append(target);
    const wrapper = mount(
      {
        components: { Drawer, DrawerContent, DrawerTitle },
        template: `
          <Drawer :open="true">
            <DrawerContent
              data-slot="custom-popup"
              :portal-props="{ to: '#drawer-target', 'data-portal-probe': 'yes' }"
            >
              <DrawerTitle>Details</DrawerTitle>
              Body
            </DrawerContent>
          </Drawer>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();

    const portal = target.querySelector("[data-slot=drawer-portal]");
    expect(portal?.getAttribute("data-portal-probe")).toBe("yes");
    expect(target.querySelector("[data-slot=custom-popup]")).not.toBeNull();
    wrapper.unmount();
    target.remove();
  });
});
