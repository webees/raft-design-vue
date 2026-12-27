import { h, nextTick, ref } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import ScrollArea from "./ScrollArea.vue";

const mounted: VueWrapper[] = [];

const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

async function settle(count = 3) {
  for (let index = 0; index < count; index += 1) {
    await frame();
  }
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = "";
});

function verticalParts(root: HTMLElement) {
  const gutter = root.querySelector<HTMLElement>(
    ':scope > [data-slot="scroll-area-gutters"] ' +
      '[data-slot="scroll-area-scrollbar"][data-orientation="vertical"]',
  );
  const thumb = gutter?.querySelector<HTMLElement>('[data-slot="scroll-area-thumb"]');
  return { gutter, thumb };
}

async function mountArea(height = 3000) {
  const contentHeight = ref(height);
  const wrapper = mount(ScrollArea, {
    attachTo: document.body,
    props: {
      style: { height: "300px", width: "200px" },
      trigger: "none",
    },
    slots: {
      default: () =>
        h("div", {
          "data-testid": "content",
          style: { height: `${contentHeight.value}px`, width: "100%" },
        }),
    },
  });
  mounted.push(wrapper);
  const root = wrapper.get('[data-slot="scroll-area"]').element as HTMLElement;
  await settle();
  return { contentHeight, root, wrapper };
}

describe("ScrollArea in real layout", () => {
  it("sizes and positions the thumb from real overflow and follows scrolling", async () => {
    const { root } = await mountArea();
    const { gutter, thumb } = verticalParts(root);
    expect(gutter).not.toBeNull();
    expect(thumb).not.toBeNull();

    const rootRect = root.getBoundingClientRect();
    const rail = gutter!.getBoundingClientRect();
    const initial = thumb!.getBoundingClientRect();
    expect(rail.top - rootRect.top).toBeCloseTo(3, 0);
    expect(rootRect.bottom - rail.bottom).toBeCloseTo(3, 0);
    expect(initial.height).toBeGreaterThan(24);
    expect(initial.height).toBeLessThan(60);

    root.scrollTop = 1200;
    root.dispatchEvent(new Event("scroll"));
    await settle();

    const moved = thumb!.getBoundingClientRect();
    const overflow = root.scrollHeight - root.clientHeight;
    const expected = (root.scrollTop / overflow) * Math.max(0, rail.height - moved.height);
    expect(moved.top - rail.top).toBeCloseTo(expected, 0);
  });

  it("drags the thumb with captured pointer movement and pages on a rail click", async () => {
    const { root } = await mountArea();
    const { gutter, thumb } = verticalParts(root);
    const thumbRect = thumb!.getBoundingClientRect();
    const center = {
      x: thumbRect.left + thumbRect.width / 2,
      y: thumbRect.top + thumbRect.height / 2,
    };

    await userEvent.pointer([
      {
        target: thumb!,
        coords: { x: thumbRect.width / 2, y: thumbRect.height / 2 },
        keys: "[MouseLeft>]",
      },
      { coords: { x: center.x, y: center.y + 80 } },
      { keys: "[/MouseLeft]" },
    ]);
    await settle();
    const dragged = root.scrollTop;
    expect(dragged).toBeGreaterThan(500);

    root.scrollTop = 0;
    root.dispatchEvent(new Event("scroll"));
    await settle();
    const railRect = gutter!.getBoundingClientRect();
    await userEvent.pointer({
      target: gutter!,
      coords: { x: railRect.width / 2, y: railRect.height - 8 },
      keys: "[MouseLeft]",
    });
    await vi.waitFor(() => {
      expect(root.scrollTop).toBeGreaterThan(0);
    });
  });

  it("adds and removes the rail when real content resizes between overflow and fit", async () => {
    const { contentHeight, root } = await mountArea(100);
    expect(verticalParts(root).gutter).toBeNull();
    expect(root.tabIndex).toBe(-1);

    contentHeight.value = 3000;
    await nextTick();
    await settle();
    expect(verticalParts(root).gutter).not.toBeNull();
    expect(root.tabIndex).toBe(0);

    contentHeight.value = 100;
    await nextTick();
    await settle(5);
    expect(verticalParts(root).gutter).toBeNull();
    expect(root.scrollHeight).toBe(root.clientHeight);
  });
});
