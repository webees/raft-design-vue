import { createSSRApp, defineComponent, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";

import InboxItemSkeletonList from "./InboxItemSkeletonList.vue";

afterEach(() => {
  vi.useRealTimers();
});

describe("InboxItemSkeletonList SSR", () => {
  it("renders the waiting marker without scheduling its delayed rows on the server", async () => {
    vi.useFakeTimers();
    const app = createSSRApp(
      defineComponent({
        setup: () => () => h(InboxItemSkeletonList, { count: 3 }),
      }),
    );
    const html = await renderToString(app);
    expect(html).toMatch(/data-waiting(?=[ >])/);
    expect(html).not.toMatch(/data-skeleton(?=[ >])/);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("shows immediate skeletons during server rendering", async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          setup: () => () => h(InboxItemSkeletonList, { count: 2, delay: 0 }),
        }),
      ),
    );
    expect(html.match(/data-skeleton(?=[ >])/g)).toHaveLength(2);
    expect(html).not.toContain("data-waiting");
  });
});
