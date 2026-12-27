import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import Lightbox from "./Lightbox.vue";
import LightboxBody from "./LightboxBody.vue";
import LightboxClose from "./LightboxClose.vue";
import LightboxContent from "./LightboxContent.vue";
import { LightboxHeader, LightboxTitle } from "./lightbox-parts";

const components = {
  Lightbox,
  LightboxBody,
  LightboxClose,
  LightboxContent,
  LightboxHeader,
  LightboxTitle,
};

describe("Lightbox", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders the scrim, content and header parts in a portal", async () => {
    mount({
      components,
      template: `
        <Lightbox default-open>
          <LightboxContent>
            <LightboxHeader>
              <LightboxTitle>Preview</LightboxTitle>
            </LightboxHeader>
            <LightboxBody>Body copy</LightboxBody>
          </LightboxContent>
        </Lightbox>
      `,
    });
    await nextTick();

    const content = document.body.querySelector('[data-slot="lightbox-content"]');
    expect(content).not.toBeNull();
    expect(document.body.querySelector('[data-slot="lightbox-backdrop"]')).not.toBeNull();
    expect(content?.querySelector('[data-slot="lightbox-header"]')).not.toBeNull();
    expect(content?.querySelector('[data-slot="lightbox-title"]')?.textContent).toBe("Preview");
    expect(content?.querySelector('[data-slot="lightbox-body"]')).not.toBeNull();
    expect(
      document.getElementById(content?.getAttribute("aria-labelledby") ?? "")?.textContent,
    ).toBe("Lightbox preview");
    expect(
      document.getElementById(content?.getAttribute("aria-describedby") ?? "")?.textContent,
    ).toContain("arrow keys");
  });

  it("uses an explicit aria-label for the dialog title", async () => {
    mount({
      components,
      template: `
        <Lightbox default-open>
          <LightboxContent aria-label="Attachment preview">
            <LightboxBody>Body copy</LightboxBody>
          </LightboxContent>
        </Lightbox>
      `,
    });
    await nextTick();

    const content = document.body.querySelector('[data-slot="lightbox-content"]');
    expect(
      document.getElementById(content?.getAttribute("aria-labelledby") ?? "")?.textContent,
    ).toBe("Attachment preview");
  });

  it("closes from the close button", async () => {
    mount({
      components,
      template: `
        <Lightbox default-open>
          <LightboxContent>
            <LightboxClose aria-label="Close" />
            <LightboxBody>Body copy</LightboxBody>
          </LightboxContent>
        </Lightbox>
      `,
    });
    await nextTick();
    const close = document.body.querySelector<HTMLButtonElement>('[data-slot="lightbox-close"]');
    expect(close).not.toBeNull();
    close?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.body.querySelector('[data-slot="lightbox-content"]')).toBeNull();
  });

  it("scrolls the document body with keys while preserving native controls and nested scrollers", async () => {
    const wrapper = mount({
      components,
      template: `
        <Lightbox default-open modal="trap-focus">
          <LightboxContent>
            <LightboxTitle>Preview</LightboxTitle>
            <LightboxBody>
              <button data-tab>One</button>
              <button data-tab>Two</button>
              <input data-field aria-label="Search" />
              <div data-scroller style="overflow-y: auto">
                <button data-inner>Inner</button>
              </div>
            </LightboxBody>
          </LightboxContent>
        </Lightbox>
      `,
    });
    await nextTick();
    const content = document.body.querySelector<HTMLElement>('[data-slot="lightbox-content"]')!;
    const body = content.querySelector<HTMLElement>('[data-slot="lightbox-body"]')!;
    const scroller = content.querySelector<HTMLElement>("[data-scroller]")!;
    Object.defineProperties(body, {
      clientHeight: { configurable: true, value: 400 },
      scrollHeight: { configurable: true, value: 1200 },
      scrollLeft: { configurable: true, value: 10, writable: true },
      scrollTop: { configurable: true, value: 100, writable: true },
    });
    Object.defineProperties(scroller, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 300 },
    });
    const scrollTo = vi.fn((options: ScrollToOptions) => {
      body.scrollLeft = options.left ?? body.scrollLeft;
      body.scrollTop = options.top ?? body.scrollTop;
    });
    Object.defineProperty(body, "scrollTo", { configurable: true, value: scrollTo });
    const keydown = (init: KeyboardEventInit, target: Element = content) => {
      const event = new KeyboardEvent("keydown", {
        bubbles: true,
        cancelable: true,
        ...init,
      });
      target.dispatchEvent(event);
      return event;
    };

    expect(keydown({ key: "ArrowDown" }).defaultPrevented).toBe(true);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 140 });
    keydown({ key: "ArrowUp" });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 100 });
    keydown({ key: "ArrowLeft" });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: -30, top: 100 });
    keydown({ key: "ArrowRight" });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 100 });
    keydown({ key: "PageDown" });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 450 });
    keydown({ key: "PageUp" });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 100 });
    keydown({ key: " ", shiftKey: true });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: -250 });
    keydown({ key: "Home" });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 0 });
    keydown({ key: "End" });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 1200 });
    keydown({ key: "Home", ctrlKey: true });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 0 });
    keydown({ key: "End", metaKey: true });
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 1200 });
    expect(keydown({ key: "PageDown", altKey: true }).defaultPrevented).toBe(false);
    const ctrlDown = keydown({ key: "ArrowDown", ctrlKey: true });
    expect(ctrlDown.defaultPrevented).toBe(true);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 10, top: 1200 });
    expect(keydown({ key: "ArrowLeft", ctrlKey: true }).defaultPrevented).toBe(false);
    const ignored = keydown({ key: "Enter" });
    expect(ignored.defaultPrevented).toBe(false);

    const count = scrollTo.mock.calls.length;
    keydown({ key: "PageDown" }, content.querySelector("[data-field]")!);
    keydown({ key: "PageDown" }, content.querySelector("[data-inner]")!);
    expect(scrollTo).toHaveBeenCalledTimes(count);
    keydown({ key: "PageDown" }, content.querySelector("[data-inner]")!.parentElement!);
    expect(scrollTo).toHaveBeenCalledTimes(count);

    const tabbable = Array.from(
      content.querySelectorAll<HTMLElement>("button, input, [tabindex]:not([tabindex='-1'])"),
    );
    for (const element of tabbable) {
      Object.defineProperty(element, "getClientRects", {
        configurable: true,
        value: () => [{ height: 20, width: 40 }],
      });
    }
    const first = tabbable[0]!;
    const last = tabbable.at(-1)!;
    last.focus();
    const forward = keydown({ key: "Tab", altKey: true }, last);
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    const backward = keydown({ key: "Tab", altKey: true, shiftKey: true }, first);
    expect(backward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
    wrapper.unmount();
  });

  it("handles non-modal focus targets, focus callbacks and modifier keys", async () => {
    const initial = document.createElement("button");
    const final = document.createElement("button");
    document.body.append(initial, final);
    const openFocus = vi.fn();
    const closeFocus = vi.fn();
    const focusInitial = vi.fn(() => initial);
    const focusFinal = vi.fn(() => final);
    const open = ref(true);
    const wrapper = mount({
      components,
      setup: () => ({ open, focusInitial, focusFinal, openFocus, closeFocus }),
      template: `
        <Lightbox v-model:open="open" :modal="false">
          <LightboxContent
            :initial-focus="focusInitial"
            :final-focus="focusFinal"
            @open-auto-focus="openFocus"
            @close-auto-focus="closeFocus"
          >
            <button data-inside>Inside</button>
          </LightboxContent>
        </Lightbox>
      `,
    });
    await nextTick();
    expect(
      document.body.querySelector<HTMLElement>('[data-slot="lightbox-content"]'),
    ).not.toBeNull();
    expect(focusInitial).toHaveBeenCalled();
    expect(document.activeElement).toBe(initial);
    expect(openFocus).toHaveBeenCalled();
    expect(document.body.querySelector('[data-slot="lightbox-backdrop"]')).not.toBeNull();
    open.value = false;
    await nextTick();
    wrapper.unmount();

    const trappedOpen = ref(true);
    const trapped = mount({
      components,
      setup: () => ({ open: trappedOpen, final, focusFinal, closeFocus }),
      template: `
        <Lightbox v-model:open="open" modal="trap-focus">
          <LightboxContent
            :initial-focus="false"
            :final-focus="focusFinal"
            @close-auto-focus="closeFocus"
          >
            <LightboxBody>Body</LightboxBody>
          </LightboxContent>
        </Lightbox>
      `,
    });
    await nextTick();
    expect(document.activeElement).not.toBe(trapped.element);
    trappedOpen.value = false;
    await nextTick();
    expect(closeFocus).toHaveBeenCalled();
    expect(document.activeElement).toBe(final);
    trapped.unmount();
    document.body.innerHTML = "";
  });

  it("leaves non-tabbable targets, middle items and unchanged modifiers alone", async () => {
    const wrapper = mount({
      components,
      template: `
        <Lightbox default-open modal="trap-focus">
          <LightboxContent>
            <LightboxBody>
              <button data-a>A</button>
              <button data-b>B</button>
              <button data-c>C</button>
            </LightboxBody>
          </LightboxContent>
        </Lightbox>
      `,
    });
    await nextTick();
    const content = document.body.querySelector<HTMLElement>('[data-slot="lightbox-content"]')!;
    const buttons = Array.from(content.querySelectorAll<HTMLElement>("button"));
    for (const button of buttons) {
      Object.defineProperty(button, "getClientRects", {
        configurable: true,
        value: () => [{ height: 20, width: 40 }],
      });
    }
    const fire = (key: string, target: EventTarget, options: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...options,
      });
      target.dispatchEvent(event);
      return event;
    };

    expect(fire("Tab", document.body).defaultPrevented).toBe(false);
    expect(fire("Tab", buttons[1]!, { altKey: true }).defaultPrevented).toBe(false);
    expect(fire("Tab", buttons[0]!, { shiftKey: true }).defaultPrevented).toBe(false);
    expect(fire("Tab", buttons[2]!, { altKey: true }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(buttons[0]);
    expect(fire("Tab", buttons[0]!, { altKey: true, shiftKey: true }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(buttons[2]);

    buttons[1]!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "x", metaKey: true, bubbles: true, cancelable: true }),
    );
    buttons[1]!.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowUp",
        altKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(content.scrollTop).toBe(0);
    wrapper.unmount();
  });
});
