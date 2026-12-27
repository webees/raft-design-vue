import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";

import "../../styles.css";
import CoachMark from "./CoachMark.vue";
import CoachMarkContent from "./CoachMarkContent.vue";
import CoachMarkNext from "./CoachMarkNext.vue";

const mounted: VueWrapper[] = [];

async function settle() {
  await nextTick();
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.replaceChildren();
});

describe("CoachMark browser behavior", () => {
  it("moves focus to Next, preserves outside Escape and dismisses once from inside", async () => {
    const anchor = document.createElement("button");
    anchor.textContent = "Anchor";
    anchor.style.cssText = "position:fixed;left:40px;top:40px";
    const outside = document.createElement("input");
    outside.setAttribute("aria-label", "Outside");
    document.body.append(anchor, outside);
    const onDismiss = vi.fn();

    const wrapper = mount(CoachMark, {
      props: { anchor, onDismiss },
      slots: {
        default: () => h(CoachMarkContent, null, () => h(CoachMarkNext, null, () => "Next")),
      },
      attachTo: document.body,
    });
    mounted.push(wrapper);
    await settle();
    const next = document.querySelector<HTMLButtonElement>('[data-slot="coach-mark-next"]');
    expect(next).not.toBeNull();
    await vi.waitFor(() => expect(document.activeElement).toBe(next));

    outside.focus();
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(onDismiss).not.toHaveBeenCalled();
    expect(anchor.getAttribute("data-located")).toBe("held");
    expect(document.querySelector('[data-slot="coach-mark-content"]')).not.toBeNull();

    next?.focus();
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(onDismiss).toHaveBeenCalledOnce());
    expect(document.querySelector('[data-slot="coach-mark-content"]')).toBeNull();
    expect(anchor.hasAttribute("data-located")).toBe(false);
  });
});
