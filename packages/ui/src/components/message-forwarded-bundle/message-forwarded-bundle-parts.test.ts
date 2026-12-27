import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";

import {
  MessageForwardedBundleAttachmentName,
  MessageForwardedBundleAttachments,
  MessageForwardedBundleHeader,
  MessageForwardedBundleHeaderContent,
  MessageForwardedBundleHeaderCount,
  MessageForwardedBundleHeaderLabel,
  MessageForwardedBundleItem,
  MessageForwardedBundleItemAuthor,
  MessageForwardedBundleItemContent,
  MessageForwardedBundleItemMeta,
  MessageForwardedBundleSource,
  MessageForwardedBundleSourceLabel,
} from "./message-forwarded-bundle-parts";

it("renders every forwarded-bundle part and preserves caller attributes", () => {
  const cases = [
    [MessageForwardedBundleHeader, "message-forwarded-bundle-header", "div"],
    [MessageForwardedBundleHeaderContent, "message-forwarded-bundle-header-content", "div"],
    [MessageForwardedBundleHeaderLabel, "message-forwarded-bundle-header-label", "span"],
    [MessageForwardedBundleHeaderCount, "message-forwarded-bundle-header-count", "span"],
    [MessageForwardedBundleSource, "message-forwarded-bundle-source", "button"],
    [MessageForwardedBundleSourceLabel, "message-forwarded-bundle-source-label", "span"],
    [MessageForwardedBundleItem, "message-forwarded-bundle-item", "article"],
    [MessageForwardedBundleItemMeta, "message-forwarded-bundle-item-meta", "div"],
    [MessageForwardedBundleItemAuthor, "message-forwarded-bundle-item-author", "span"],
    [MessageForwardedBundleItemContent, "message-forwarded-bundle-item-content", "div"],
    [MessageForwardedBundleAttachments, "message-forwarded-bundle-attachments", "div"],
    [MessageForwardedBundleAttachmentName, "message-forwarded-bundle-attachment-name", "span"],
  ] as const;

  for (const [component, slot, tag] of cases) {
    const defaultWrapper = mount(component, {
      slots: { default: "Content" },
    });
    expect(defaultWrapper.attributes("data-slot")).toBe(slot);
    expect(defaultWrapper.element.tagName.toLowerCase()).toBe(tag);
    expect(defaultWrapper.text()).toContain("Content");

    const customWrapper = mount(component, {
      attrs: { class: "caller-class", "data-slot": "caller-slot" },
      slots: { default: "Content" },
    });

    expect(customWrapper.attributes("data-slot")).toBe("caller-slot");
    expect(customWrapper.classes(), `${slot} keeps caller classes`).toContain("caller-class");
    expect(customWrapper.text()).toContain("Content");
  }
});
