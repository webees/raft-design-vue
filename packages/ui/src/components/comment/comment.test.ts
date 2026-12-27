import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import CommentMargin from "./CommentMargin.vue";
import CommentMarginItem from "./CommentMarginItem.vue";
import CommentMarker from "./CommentMarker.vue";
import CommentEntryBody from "./CommentEntryBody.vue";
import { CommentCardQuote } from "./comment-card-parts";
import { CommentEntry } from "./comment-entry-parts";
import { resolveCommentMarginLayout } from "./comment-margin-layout";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Comment", () => {
  it("stacks margin cards without overlapping", () => {
    const { tops, height } = resolveCommentMarginLayout([
      { id: "a", top: 0, height: 100 },
      { id: "b", top: 40, height: 100 },
      { id: "c", top: 42, height: 50 },
    ]);

    expect(tops.a).toBe(0);
    expect(tops.b).toBe(108);
    expect(tops.c).toBe(216);
    expect(height).toBe(266);
  });

  it("keeps the active card at its anchor and pushes earlier cards up", () => {
    const { tops } = resolveCommentMarginLayout(
      [
        { id: "a", top: 200, height: 100 },
        { id: "b", top: 120, height: 100 },
      ],
      { activeId: "b" },
    );

    expect(tops.b).toBe(120);
    expect(tops.a).toBe(228);
  });

  it("marks the active anchor", () => {
    const wrapper = mount(CommentMarker, { props: { active: true }, slots: { default: "2" } });
    expect(wrapper.attributes("data-active")).toBe("");
    expect(wrapper.attributes("data-slot")).toBe("comment-marker");
  });

  it("keeps upstream default tags and lets callers override slots and button types", () => {
    const body = mount(CommentEntryBody, { slots: { default: "Text" } });
    const entry = mount(CommentEntry, { slots: { default: "Entry" } });
    const quote = mount(CommentCardQuote, { slots: { default: "Quote" } });
    const marker = mount(CommentMarker, {
      attrs: { "data-slot": "custom-marker", type: "submit" },
      slots: { default: "2" },
    });
    const item = mount(CommentMarginItem, {
      props: { as: "button", top: 0 },
      attrs: { "data-slot": "custom-item", type: "submit" },
    });

    expect(body.element.tagName).toBe("DIV");
    expect(entry.element.tagName).toBe("DIV");
    expect(quote.element.tagName).toBe("SPAN");
    expect(marker.attributes("data-slot")).toBe("custom-marker");
    expect(marker.attributes("type")).toBe("submit");
    expect(item.attributes("data-slot")).toBe("custom-item");
    expect(item.attributes("type")).toBe("submit");
  });

  it("lets callers override the margin slot and cancels a pending animation on unmount", async () => {
    const request = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(17);
    const cancel = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    const wrapper = mount(CommentMargin, {
      attrs: { "data-slot": "custom-margin" },
      slots: { default: () => h(CommentMarginItem, { top: 24 }, () => "Note") },
    });

    expect(wrapper.attributes("data-slot")).toBe("custom-margin");
    await nextTick();
    expect(request).toHaveBeenCalledTimes(1);

    wrapper.unmount();
    expect(cancel).toHaveBeenCalledWith(17);
  });
});
