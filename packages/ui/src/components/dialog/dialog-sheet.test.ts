import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import Dialog from "./Dialog.vue";
import DialogBody from "./DialogBody.vue";
import DialogClose from "./DialogClose.vue";
import DialogCommit from "./DialogCommit.vue";
import DialogFooter from "./DialogFooter.vue";
import DialogHeader from "./DialogHeader.vue";
import DialogSheetBack from "./DialogSheetBack.vue";
import DialogSheetContent from "./DialogSheetContent.vue";
import DialogTitle from "./DialogTitle.vue";
import TextLink from "../text-link/TextLink.vue";

function mountSheet() {
  return mount(
    {
      components: {
        Dialog,
        DialogSheetContent,
        DialogHeader,
        DialogTitle,
        DialogBody,
        DialogFooter,
        TextLink,
      },
      template: `
        <Dialog default-open>
          <DialogSheetContent sheet>
            <DialogHeader>
              <DialogTitle>Create channel</DialogTitle>
            </DialogHeader>
            <DialogBody>Body</DialogBody>
            <DialogFooter>
              <TextLink href="#">Learn more</TextLink>
            </DialogFooter>
          </DialogSheetContent>
        </Dialog>
      `,
    },
    { attachTo: document.body },
  );
}

describe("DialogSheet", () => {
  it("marks the surface and head as a sheet", async () => {
    const wrapper = mountSheet();
    await nextTick();
    await nextTick();
    expect(document.querySelector("[data-sheet]")).not.toBeNull();
    expect(document.querySelector("[data-slot=dialog-header][data-sheet]")).not.toBeNull();
    wrapper.unmount();
  });

  it("moves the footer's silent note to the end of the body", async () => {
    const wrapper = mountSheet();
    await nextTick();
    await nextTick();
    const bodyEnd = document.querySelector("[data-slot=dialog-sheet-body-end]");
    await vi.waitFor(() => expect(bodyEnd?.textContent).toContain("Learn more"));
    expect(document.querySelector("[data-slot=dialog-footer]")?.hasAttribute("hidden")).toBe(true);
    wrapper.unmount();
  });

  it("animates resize changes once, respects reduced motion and ending styles, and scrolls problems", async () => {
    vi.useFakeTimers();
    const callbacks: Array<() => void> = [];
    class FakeResizeObserver {
      constructor(callback: () => void) {
        callbacks.push(callback);
      }
      observe() {}
      disconnect() {}
    }
    const originalResize = window.ResizeObserver;
    const originalMatchMedia = window.matchMedia;
    let reducedMatches = false;
    const media = {
      get matches() {
        return reducedMatches;
      },
      addEventListener() {},
      removeEventListener() {},
    };
    Object.defineProperty(window, "ResizeObserver", {
      configurable: true,
      value: FakeResizeObserver,
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: () => media,
    });
    const wrapper = mountSheet();
    await nextTick();
    await nextTick();
    const popup = document.querySelector<HTMLElement>('[data-slot="dialog-content"]')!;
    let box = { height: 100, width: 300 };
    vi.spyOn(popup, "getBoundingClientRect").mockImplementation(() => box as DOMRect);
    expect(callbacks.length).toBeGreaterThan(0);
    const fire = () => {
      for (const callback of callbacks) callback();
    };
    fire();
    box = { height: 120, width: 300 };
    fire();
    expect(popup.style.getPropertyValue("--dialog-sheet-height")).toBe("120px");
    fire();
    box = { height: 140, width: 300 };
    fire();
    expect(popup.style.getPropertyValue("--dialog-sheet-height")).toBe("120px");
    vi.advanceTimersByTime(260);
    await nextTick();
    expect(popup.style.getPropertyValue("--dialog-sheet-height")).toBe("");

    box = { height: 160, width: 300 };
    fire();
    expect(popup.style.getPropertyValue("--dialog-sheet-height")).toBe("160px");
    vi.advanceTimersByTime(260);
    await nextTick();
    expect(popup.style.getPropertyValue("--dialog-sheet-height")).toBe("");
    reducedMatches = true;
    box = { height: 170, width: 300 };
    fire();
    expect(popup.style.getPropertyValue("--dialog-sheet-height")).toBe("");
    reducedMatches = false;
    box = { height: 180, width: 320 };
    fire();
    expect(popup.style.getPropertyValue("--dialog-sheet-height")).toBe("");
    popup.setAttribute("data-ending-style", "");
    box = { height: 200, width: 320 };
    fire();
    expect(popup.style.getPropertyValue("--dialog-sheet-height")).toBe("");

    wrapper.unmount();
    Object.defineProperty(window, "ResizeObserver", {
      configurable: true,
      value: originalResize,
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: originalMatchMedia,
    });
    vi.useRealTimers();
  });

  it("scrolls newly inserted problems into view and ignores text nodes", async () => {
    const wrapper = mountSheet();
    await nextTick();
    await nextTick();
    const popup = document.querySelector<HTMLElement>('[data-slot="dialog-content"]')!;
    let scrolled = 0;
    const alert = document.createElement("div");
    alert.setAttribute("role", "alert");
    alert.scrollIntoView = vi.fn(() => {
      scrolled += 1;
    });
    popup.append(alert);
    await nextTick();
    expect(scrolled).toBe(1);
    const nested = document.createElement("div");
    const banner = document.createElement("div");
    banner.setAttribute("data-slot", "banner");
    banner.setAttribute("data-status", "destructive");
    banner.scrollIntoView = vi.fn(() => {
      scrolled += 1;
    });
    nested.append(banner);
    popup.append(nested);
    await nextTick();
    expect(scrolled).toBe(2);
    popup.append("text");
    await nextTick();
    expect(scrolled).toBe(2);
    wrapper.unmount();
  });

  it("renders desktop dialog content when sheet is undefined,", async () => {
    const wrapper = mount(
      {
        components: { Dialog, DialogSheetContent, DialogHeader, DialogTitle, DialogBody },
        template: `
          <Dialog default-open>
            <DialogSheetContent :sheet="false" placement="top">
              <DialogHeader><DialogTitle>Title</DialogTitle></DialogHeader>
              <DialogBody>Body</DialogBody>
            </DialogSheetContent>
          </Dialog>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();
    const content = document.querySelector<HTMLElement>('[data-slot="dialog-content"]')!;
    expect(content.hasAttribute("data-sheet")).toBe(false);
    expect(content.getAttribute("data-placement")).toBe("top");
    wrapper.unmount();
  });

  it("puts the close first in the DOM, even when written last", async () => {
    const wrapper = mount(
      {
        components: { Dialog, DialogSheetContent, DialogHeader, DialogTitle, DialogClose },
        template: `
          <Dialog default-open>
            <DialogSheetContent sheet>
              <DialogHeader>
                <DialogTitle>Create channel</DialogTitle>
                <DialogClose />
              </DialogHeader>
            </DialogSheetContent>
          </Dialog>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();

    const head = document.querySelector("[data-slot=dialog-header]")!;
    expect(head.firstElementChild?.getAttribute("data-slot")).toBe("dialog-close");
    wrapper.unmount();
  });

  it("prefers a back action over close at the start of the head", async () => {
    const wrapper = mount(
      {
        components: {
          Dialog,
          DialogSheetContent,
          DialogHeader,
          DialogTitle,
          DialogClose,
          DialogSheetBack,
        },
        template: `
          <Dialog default-open>
            <DialogSheetContent sheet>
              <DialogHeader>
                <DialogTitle>Step two</DialogTitle>
                <DialogClose />
                <DialogSheetBack />
              </DialogHeader>
            </DialogSheetContent>
          </Dialog>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();

    const head = document.querySelector("[data-slot=dialog-header]")!;
    expect(head.firstElementChild?.getAttribute("data-slot")).toBe("dialog-sheet-back");
    wrapper.unmount();
  });

  it("applies sheet title styling only inside the head", async () => {
    const wrapper = mount(
      {
        components: { Dialog, DialogSheetContent, DialogHeader, DialogBody, DialogTitle },
        template: `
          <Dialog default-open>
            <DialogSheetContent sheet>
              <DialogHeader><DialogTitle>Head title</DialogTitle></DialogHeader>
              <DialogBody><DialogTitle>Body title</DialogTitle></DialogBody>
            </DialogSheetContent>
          </Dialog>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();

    const titles = [...document.querySelectorAll("[data-slot=dialog-title]")];
    const headTitle = titles.find((node) => node.textContent?.includes("Head title"));
    const bodyTitle = titles.find((node) => node.textContent?.includes("Body title"));
    expect(headTitle?.className).toContain("flex-1");
    expect(bodyTitle?.className).not.toContain("flex-1");
    wrapper.unmount();
  });

  it("warns when a submit commit in a sheet cannot find a form", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = mount(
      {
        components: {
          Dialog,
          DialogSheetContent,
          DialogHeader,
          DialogTitle,
          DialogFooter,
          DialogCommit,
        },
        template: `
          <Dialog default-open>
            <DialogSheetContent sheet>
              <DialogHeader><DialogTitle>Create channel</DialogTitle></DialogHeader>
              <DialogFooter><DialogCommit type="submit">Create</DialogCommit></DialogFooter>
            </DialogSheetContent>
          </Dialog>
        `,
      },
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("isn't inside a form and has no `form`"),
    );
    wrapper.unmount();
    warn.mockRestore();
  });
});
