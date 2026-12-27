import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";

import { NotificationCenter } from "./NotificationCenter";
import NotificationCenterPopup from "./NotificationCenterPopup.vue";
import NotificationCenterTrigger from "./NotificationCenterTrigger.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

function mountCenter(initialFocus: boolean) {
  return mount(NotificationCenter, {
    attachTo: document.body,
    props: { defaultOpen: true },
    slots: {
      default: () => [
        h(NotificationCenterTrigger, {}, { default: () => "Notifications" }),
        h(
          NotificationCenterPopup,
          { initialFocus },
          { default: () => h("button", { id: "first-action" }, "Mark all read") },
        ),
      ],
    },
  });
}

describe("NotificationCenterPopup", () => {
  it("keeps focus on the trigger unless initialFocus is on", async () => {
    mountCenter(false);
    await nextTick();
    await nextTick();

    expect(document.activeElement?.id).not.toBe("first-action");

    document.body.innerHTML = "";
    mountCenter(true);
    await nextTick();
    await nextTick();

    expect(document.activeElement?.id).toBe("first-action");
  });

  it("renders one labelled dialog on the Reka popup", async () => {
    const wrapper = mountCenter(false);
    await nextTick();
    await nextTick();

    const dialogs = document.body.querySelectorAll("[role=dialog]");
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]?.getAttribute("data-slot")).toBe("notification-center-popup");
    expect(dialogs[0]?.getAttribute("aria-label")).toBe("Notification center");
    wrapper.unmount();
  });

  it("closes when its anchor is disconnected", async () => {
    const anchor = document.createElement("button");
    document.body.append(anchor);
    const onUpdateOpen = vi.fn();
    Object.defineProperties(document.documentElement, {
      clientWidth: { configurable: true, value: 800 },
      clientHeight: { configurable: true, value: 600 },
    });
    const wrapper = mount(NotificationCenter, {
      attachTo: document.body,
      props: { open: true, "onUpdate:open": onUpdateOpen },
      slots: {
        default: () => [
          h(NotificationCenterTrigger, {}, { default: () => "Notifications" }),
          h(NotificationCenterPopup, { anchor }, { default: () => "Body" }),
        ],
      },
    });
    await nextTick();
    await nextTick();
    anchor.remove();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onUpdateOpen).toHaveBeenCalledWith(false);
    wrapper.unmount();
    Object.defineProperties(document.documentElement, {
      clientWidth: { configurable: true, value: 0 },
      clientHeight: { configurable: true, value: 0 },
    });
  });
});
