import { mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import { Tab } from "../tab/index";
import TooltipProvider from "../tooltip/TooltipProvider.vue";
import TabBar from "./TabBar.vue";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("TabBar insertion rule in a browser", () => {
  it("moves the drop line with a pixel length when insertAt changes", async () => {
    const host = document.createElement("div");
    host.style.width = "720px";
    document.body.append(host);
    const insertAt = ref(1);
    const Harness = defineComponent({
      setup: () => () =>
        h(TooltipProvider, null, {
          default: () =>
            h(
              TabBar,
              {
                label: "Tabs",
                value: "a",
                insertAt: insertAt.value,
                onValueChange: () => {},
              },
              {
                default: () => [
                  h(Tab, { value: "a", title: "Alpha", source: "app" }),
                  h(Tab, { value: "b", title: "Beta", source: "app" }),
                ],
              },
            ),
        }),
    });
    const wrapper = mount(Harness, { attachTo: host });
    mounted.push(wrapper);

    const line = await vi.waitFor(() => {
      const element = host.querySelector<HTMLElement>('[data-slot="tab-drop-line"]');
      expect(element).not.toBeNull();
      expect(element!.getBoundingClientRect().width).toBeGreaterThan(0);
      return element!;
    });
    const first = line.getBoundingClientRect().x;
    expect(line.style.left).toMatch(/px$/);

    insertAt.value = 2;
    await nextTick();
    await vi.waitFor(() => {
      expect(line.getBoundingClientRect().x).toBeGreaterThan(first);
    });
    expect(line.style.left).toMatch(/px$/);
  });
});
