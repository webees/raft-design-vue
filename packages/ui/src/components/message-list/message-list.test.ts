import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import MessageList from "./MessageList.vue";
import { MessageListJumpControls, MessageListJumpPillDismiss, MessageListNotice } from "./parts";
import MessageListJumpPill from "./MessageListJumpPill.vue";

function stubMatchMedia(matches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const query = {
    matches,
    media: "(max-width: 767px)",
    onchange: null,
    addEventListener: (_: string, handler: (event: MediaQueryListEvent) => void) => {
      listeners.add(handler);
    },
    removeEventListener: (_: string, handler: (event: MediaQueryListEvent) => void) => {
      listeners.delete(handler);
    },
    addListener: (handler: (event: MediaQueryListEvent) => void) => listeners.add(handler),
    removeListener: (handler: (event: MediaQueryListEvent) => void) => listeners.delete(handler),
    dispatchEvent: () => false,
  };
  vi.stubGlobal("matchMedia", () => query);
  return query;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MessageList", () => {
  it("uses a drawn ScrollArea viewport above the phone breakpoint", () => {
    stubMatchMedia(false);
    const wrapper = mount(MessageList, {
      attrs: { class: "custom-viewport", rootClassName: "custom-root" },
      slots: { default: () => h("p", "hello") },
    });

    expect(wrapper.attributes("data-slot")).toBe("message-list");
    expect(wrapper.classes()).toContain("custom-root");

    const viewport = wrapper.find('[data-slot="message-list-viewport"]');
    expect(viewport.exists()).toBe(true);
    expect(viewport.attributes("data-slot")).toBe("message-list-viewport");
    expect(viewport.classes()).toContain("custom-viewport");
    expect(wrapper.find('[data-slot="scroll-area-content"]').text()).toBe("hello");
  });

  it("uses a native scroller below the phone breakpoint", () => {
    stubMatchMedia(true);
    const wrapper = mount(MessageList, {
      props: { style: "color: red" },
      slots: { default: () => h("p", "hello") },
    });

    const viewport = wrapper.find('[data-slot="message-list-viewport"]');
    expect(viewport.exists()).toBe(true);
    expect(viewport.classes()).toContain("overflow-y-auto");
    expect(viewport.attributes("style")).toContain("color: red");
    expect(viewport.attributes("style")).toContain("overflow-x: hidden");
    expect(wrapper.find('[data-slot="scroll-area"]').exists()).toBe(false);
    expect(wrapper.text()).toContain("hello");
  });

  it("floats the jump controls on the requested edge", () => {
    const wrapper = mount(MessageListJumpControls, {
      props: { side: "top" },
      attrs: { class: "custom" },
    });
    expect(wrapper.attributes("data-slot")).toBe("message-list-jump-controls");
    expect(wrapper.attributes("data-side")).toBe("top");
    expect(wrapper.classes()).toContain("custom");
    expect(wrapper.classes()).toContain("top-3");
  });

  it("renders jump pills with the outline button recipe and content slot", () => {
    const wrapper = mount(MessageListJumpPill, {
      slots: { default: () => "New messages" },
    });
    const pill = wrapper.get('[data-slot="message-list-jump-pill"]');
    expect(pill.element.tagName).toBe("BUTTON");
    expect(pill.classes()).toContain("h-control-small");
    expect(pill.find('[data-slot="message-list-jump-pill-content"]').text()).toBe("New messages");
  });

  it("keeps disabled semantics for native buttons, links and asChild pills", async () => {
    const onClick = vi.fn();
    const native = mount(MessageListJumpPill, {
      props: { disabled: true },
      attrs: { onClick },
      slots: { default: () => "New messages" },
    });
    expect(native.attributes("disabled")).toBeDefined();
    expect(native.attributes("aria-disabled")).toBeUndefined();
    await native.get("button").trigger("click");
    expect(onClick).not.toHaveBeenCalled();

    const focusable = mount(MessageListJumpPill, {
      props: { disabled: true, focusableWhenDisabled: true },
      slots: { default: () => "New messages" },
    });
    expect(focusable.attributes("disabled")).toBeUndefined();
    expect(focusable.attributes("aria-disabled")).toBe("true");

    const link = mount(MessageListJumpPill, {
      props: { disabled: true, as: "a" },
      slots: { default: () => "New messages" },
    });
    expect(link.attributes("disabled")).toBeUndefined();
    expect(link.attributes("aria-disabled")).toBe("true");
    expect(link.attributes("type")).toBeUndefined();

    const asChild = mount(MessageListJumpPill, {
      props: { asChild: true },
      slots: { default: () => "New messages" },
    });
    expect(asChild.attributes("type")).toBeUndefined();
    expect(asChild.text()).toContain("New messages");
  });

  it("guards loading presses without disabling focusable disabled styling", async () => {
    const onClick = vi.fn();
    const loading = mount(MessageListJumpPill, {
      props: { loading: true },
      attrs: { onClick },
      slots: { default: () => "New messages" },
    });
    await loading.get("button").trigger("click");
    expect(onClick).not.toHaveBeenCalled();

    const enabled = mount(MessageListJumpPill, {
      props: { focusableWhenDisabled: true },
      attrs: { onClick, type: "submit" },
      slots: { default: () => "New messages" },
    });
    await enabled.get("button").trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(enabled.attributes("aria-disabled")).toBeUndefined();
    expect(enabled.attributes("type")).toBe("submit");

    const link = mount(MessageListJumpPill, {
      props: { as: "a" },
      slots: { default: () => "New messages" },
    });
    expect(link.attributes("type")).toBeUndefined();
  });

  it("renders the dismiss pill at icon size", () => {
    const wrapper = mount(MessageListJumpPillDismiss, {
      attrs: { "aria-label": "Dismiss" },
    });
    const pill = wrapper.get('[data-slot="message-list-jump-pill-dismiss"]');
    expect(pill.attributes("aria-label")).toBe("Dismiss");
    expect(pill.classes()).toContain("size-control-small");
    expect(pill.find('[data-slot="message-list-jump-pill-dismiss-content"]').exists()).toBe(true);
  });

  it("applies the requested notice tone", () => {
    const wrapper = mount(MessageListNotice, {
      props: { tone: "muted" },
      slots: { default: () => "Older messages are hidden" },
    });
    expect(wrapper.classes()).toContain("text-foreground-muted");
  });
});
