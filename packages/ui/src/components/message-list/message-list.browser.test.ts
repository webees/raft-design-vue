import { mount, type VueWrapper } from "@vue/test-utils";
import { page } from "vitest/browser";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import MessageList from "./MessageList.vue";
import MessageListJumpPill from "./MessageListJumpPill.vue";
import { MessageListEndFade } from "./parts";

const mounted: VueWrapper[] = [];

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

function mountList() {
  const wrapper = mount(MessageList, {
    attachTo: document.body,
    props: {
      "aria-label": "Conversation",
      style: { width: "360px", height: "180px" },
    },
    slots: {
      default: () =>
        Array.from({ length: 20 }, (_, index) =>
          h("p", { style: "height: 32px;margin:0" }, `Message ${index + 1}`),
        ),
    },
  });
  mounted.push(wrapper);
  const viewport = () => (wrapper.vm as unknown as { viewport: HTMLElement | null }).viewport;
  return { wrapper, viewport };
}

describe("MessageList in a browser", () => {
  it("exposes the real desktop scroll element", async () => {
    const list = mountList();
    const viewport = list.viewport();
    expect(viewport).toBeInstanceOf(HTMLElement);
    expect(viewport?.getAttribute("data-slot")).toBe("message-list-viewport");
    expect(viewport?.getAttribute("aria-label")).toBe("Conversation");
    await vi.waitFor(() => expect(viewport!.scrollHeight).toBeGreaterThan(viewport!.clientHeight));
    expect(getComputedStyle(viewport!).overflowY).toBe("auto");
  });

  it("follows the mobile media query and exposes the element that actually scrolls", async () => {
    const list = mountList();
    const desktop = list.viewport();
    expect(desktop).toBeInstanceOf(HTMLElement);

    await page.viewport(600, 800);
    await vi.waitFor(() => expect(list.viewport()).not.toBe(desktop));
    const mobile = list.viewport();
    expect(mobile).toBeInstanceOf(HTMLElement);
    expect(mobile?.getAttribute("data-slot")).toBe("message-list-viewport");
    expect(mobile?.getAttribute("aria-label")).toBe("Conversation");
    await vi.waitFor(() => expect(mobile!.scrollHeight).toBeGreaterThan(mobile!.clientHeight));
    expect(getComputedStyle(mobile!).overflowY).toBe("auto");
    expect(getComputedStyle(mobile!).overflowX).toBe("hidden");

    await page.viewport(1280, 800);
    await vi.waitFor(() => expect(list.viewport()).not.toBe(mobile));
    expect(list.viewport()).toBeInstanceOf(HTMLElement);
  });

  it("keeps caller presentation attributes on decorative and dismissible boundaries", () => {
    const endFade = mount(MessageListEndFade, {
      props: { "aria-hidden": "false", "data-slot": "custom-fade" },
    });
    mounted.push(endFade);
    expect(endFade.attributes()).toMatchObject({
      "aria-hidden": "false",
      "data-slot": "custom-fade",
    });
  });

  it("blocks anchor activation while loading or disabled and preserves explicit aria-disabled", async () => {
    const blockedClick = vi.fn();
    const blocked = mount(MessageListJumpPill, {
      attachTo: document.body,
      props: {
        as: "a",
        loading: true,
        disabled: true,
        focusableWhenDisabled: false,
        "data-testid": "loading-link",
      },
      attrs: { href: "#jump", onClick: blockedClick },
      slots: { default: () => "Jump" },
    });
    mounted.push(blocked);
    const loadingLink = document.querySelector<HTMLAnchorElement>('[data-testid="loading-link"]')!;
    expect(loadingLink.getAttribute("aria-disabled")).toBe("true");
    loadingLink.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(blockedClick).not.toHaveBeenCalled();
    expect(location.hash).toBe("");

    const idle = mount(MessageListJumpPill, {
      attachTo: document.body,
      props: {
        as: "a",
        "aria-disabled": "true",
        href: "#idle",
        "data-testid": "idle-link",
      },
      slots: { default: () => "Jump" },
    });
    mounted.push(idle);
    const idleLink = document.querySelector<HTMLAnchorElement>('[data-testid="idle-link"]')!;
    expect(idleLink.getAttribute("aria-disabled")).toBe("true");
  });
});
