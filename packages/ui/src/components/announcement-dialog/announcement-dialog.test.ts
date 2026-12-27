import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnnouncementDialog,
  AnnouncementDialogAction,
  AnnouncementDialogBody,
  AnnouncementDialogContent,
  AnnouncementDialogTitle,
} from "./index";
import {
  AnnouncementDialogFooter,
  AnnouncementDialogHeader,
  AnnouncementDialogPicture,
  AnnouncementDialogText,
} from "./parts";
import AnnouncementDialogLabel from "./AnnouncementDialogLabel.vue";
import AnnouncementDialogSecondaryAction from "./AnnouncementDialogSecondaryAction.vue";

describe("announcement-dialog", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("labels the announcement with an attention square", () => {
    const wrapper = mount(AnnouncementDialogLabel, { slots: { default: "What's new" } });

    expect(wrapper.attributes("data-slot")).toBe("announcement-label");
    expect(wrapper.classes()).toContain("text-caption");
    expect(wrapper.find("[aria-hidden=true]").classes()).toContain("bg-attention-400");
  });

  it("scrolls its body natively and caps it at 70dvh", () => {
    const wrapper = mount(AnnouncementDialogBody, {
      attrs: { "data-slot": "custom-body" },
      slots: { default: "Notes" },
    });

    expect(wrapper.attributes("data-slot")).toBe("custom-body");
    expect(wrapper.attributes("tabindex")).toBeUndefined();
    expect(wrapper.classes()).toContain("r-scroll-area");
    expect(wrapper.classes()).toContain("max-h-[70dvh]");
  });

  it("lays out header, picture, text and footer", () => {
    const header = mount(AnnouncementDialogHeader);
    const picture = mount(AnnouncementDialogPicture);
    const text = mount(AnnouncementDialogText, { slots: { default: "<p>Body</p>" } });
    const footer = mount(AnnouncementDialogFooter);

    expect(header.attributes("data-slot")).toBe("announcement-header");
    expect(picture.classes()).toContain("h-44");
    expect(text.classes()).toContain("text-subhead");
    expect(footer.classes()).toContain("justify-between");
  });

  it("makes the primary action the announcement target", () => {
    const action = mount(AnnouncementDialogAction, { slots: { default: "Read more" } });
    const secondary = mount(AnnouncementDialogSecondaryAction, {
      slots: { default: "Dismiss" },
    });

    expect(action.attributes("data-announcement-action")).toBeDefined();
    expect(action.classes()).toContain("font-bold");
    expect(secondary.classes()).toContain("whitespace-normal");
  });

  it("focuses the primary action inside its own dialog", async () => {
    const decoy = document.createElement("button");
    decoy.id = "decoy-announcement-action";
    decoy.dataset.announcementAction = "";
    document.body.appendChild(decoy);
    const wrapper = mount(AnnouncementDialog, {
      props: { open: true },
      slots: {
        default: () =>
          h(AnnouncementDialogContent, { "aria-describedby": "update-description" }, () => [
            h(AnnouncementDialogTitle, null, () => "Update"),
            h("p", { id: "update-description" }, "Details"),
            h(AnnouncementDialogAction, null, () => "Read more"),
          ]),
      },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();

    expect(document.activeElement).toBe(
      document.querySelector("[data-announcement-action]:not(#decoy-announcement-action)"),
    );
    wrapper.unmount();
  });
});
