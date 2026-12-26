import { mount, type VueWrapper } from "@vue/test-utils";
import { cdp, userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

import "../../styles.css";
import { isChromium } from "../../test/browser-engine";
import MobileNavItem from "./MobileNavItem.vue";
import MobileNavRoot from "./MobileNavRoot.vue";
import MobileNavServerItem from "./MobileNavServerItem.vue";
import MobileNavServerPopover from "./MobileNavServerPopover.vue";
import MobileNavServerPopoverContent from "./MobileNavServerPopoverContent.vue";
import MobileNavServerPopoverDestinations from "./MobileNavServerPopoverDestinations.vue";
import MobileNavServerPopoverList from "./MobileNavServerPopoverList.vue";
import {
  MobileNavServerPopoverDestination,
  MobileNavServerPopoverGroup,
  MobileNavServerPopoverRow,
  MobileNavServerPopoverRowLabel,
} from "./mobile-nav-server-parts";
import { MobileNavLabel } from "./parts";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

interface PhoneOptions {
  servers?: number;
  current?: number;
}

function mountPopover({ servers = 1, current = 0 }: PhoneOptions = {}) {
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          "div",
          {
            style:
              "width:390px;height:700px;display:flex;flex-direction:column;justify-content:flex-end",
          },
          h(
            MobileNavRoot,
            { "aria-label": "Primary", "data-testid": "bar" },
            {
              default: () => [
                h(
                  MobileNavItem,
                  { selected: true, "data-testid": "home" },
                  {
                    default: () => [
                      h("span", "H"),
                      h(MobileNavLabel, {}, { default: () => "Home" }),
                    ],
                  },
                ),
                h(
                  MobileNavServerPopover,
                  {},
                  {
                    default: () => [
                      h(
                        MobileNavServerItem,
                        { "aria-label": "Raft HQ", "data-testid": "server-tab" },
                        { default: () => h(MobileNavLabel, {}, { default: () => "Raft HQ" }) },
                      ),
                      h(
                        MobileNavServerPopoverContent,
                        { "aria-label": "Servers" },
                        {
                          default: () => [
                            h(
                              MobileNavServerPopoverList,
                              { "data-testid": "list" },
                              {
                                default: () =>
                                  Array.from({ length: servers }, (_, index) =>
                                    h(
                                      MobileNavServerPopoverRow,
                                      {
                                        "data-testid": "row",
                                        "aria-current": index === current ? "true" : undefined,
                                      },
                                      {
                                        default: () =>
                                          h(
                                            MobileNavServerPopoverRowLabel,
                                            { "data-testid": "row-label" },
                                            { default: () => `Server ${index + 1}` },
                                          ),
                                      },
                                    ),
                                  ),
                              },
                            ),
                            h(
                              MobileNavServerPopoverGroup,
                              { "data-testid": "footer" },
                              {
                                default: () =>
                                  h(
                                    MobileNavServerPopoverRow,
                                    {},
                                    {
                                      default: () => [
                                        h(
                                          MobileNavServerPopoverRowLabel,
                                          {},
                                          { default: () => "Switch or Create Server" },
                                        ),
                                      ],
                                    },
                                  ),
                              },
                            ),
                            h(
                              MobileNavServerPopoverDestinations,
                              { "aria-label": "Raft HQ", "data-testid": "destinations" },
                              {
                                default: () =>
                                  ["Members", "Computers", "Settings"].map((page) =>
                                    h(
                                      MobileNavServerPopoverDestination,
                                      { "data-testid": "page" },
                                      { default: () => h("span", page) },
                                    ),
                                  ),
                              },
                            ),
                          ],
                        },
                      ),
                    ],
                  },
                ),
              ],
            },
          ),
        );
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  const root = wrapper.element as HTMLElement;
  const tab = root.querySelector<HTMLElement>('[data-testid="server-tab"]')!;
  const menu = () => document.querySelector<HTMLElement>('[role="dialog"][aria-label="Servers"]');
  const rows = () => Array.from(document.querySelectorAll<HTMLElement>('[data-testid="row"]'));
  return { wrapper, tab, menu, rows };
}

async function touch(type: "touchStart" | "touchEnd", x: number, y: number) {
  await cdp().send("Input.dispatchTouchEvent", {
    type,
    touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }],
  });
}

async function tap(tab: HTMLElement) {
  const box = tab.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await touch("touchStart", x, y);
  await touch("touchEnd", x, y);
}

describe("MobileNavServerPopover in a browser", () => {
  it.skipIf(!isChromium)(
    "opens on a real touch, focuses the popup, closes on Escape, and restores focus to the tab",
    async () => {
      const { tab, menu } = mountPopover();
      await tap(tab);
      const popup = await vi.waitFor(() => {
        const element = menu();
        expect(element).not.toBeNull();
        return element!;
      });
      await vi.waitFor(() => expect(popup.contains(document.activeElement)).toBe(true));

      await userEvent.keyboard("{Escape}");
      await vi.waitFor(() => expect(menu()).toBeNull());
      await vi.waitFor(() => expect(document.activeElement).toBe(tab));
      expect(tab.getAttribute("aria-expanded")).toBe("false");
    },
  );

  it.skipIf(!isChromium)(
    "opens on a 500ms long press and keeps the menu open when the finger lifts",
    async () => {
      const { tab, menu } = mountPopover();
      const box = tab.getBoundingClientRect();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await touch("touchStart", x, y);
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(menu()).toBeNull();
      await new Promise((resolve) => setTimeout(resolve, 280));
      await vi.waitFor(() => expect(menu()).not.toBeNull());
      await touch("touchEnd", x, y);
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(menu()).not.toBeNull();
      expect(tab.getAttribute("aria-expanded")).toBe("true");
    },
  );

  it.skipIf(!isChromium)(
    "rises 8px above the bar and 8px inside each side, with scrolling rows and pinned footer",
    async () => {
      const { wrapper, tab, menu, rows } = mountPopover({ servers: 20 });
      await tap(tab);
      const popup = await vi.waitFor(() => {
        const element = menu();
        expect(element).not.toBeNull();
        return element!.getBoundingClientRect();
      });
      const bar = (wrapper.element as HTMLElement)
        .querySelector<HTMLElement>('[data-testid="bar"]')!
        .getBoundingClientRect();
      expect(bar.width).toBe(390);
      expect(popup.left - bar.left).toBeCloseTo(8, 0);
      expect(bar.right - popup.right).toBeCloseTo(8, 0);
      expect(bar.top - popup.bottom).toBeCloseTo(8, 0);
      expect(popup.height).toBeLessThanOrEqual(window.innerHeight * 0.6 + 1);

      const list = document.querySelector<HTMLElement>('[data-testid="list"]')!;
      const footer = document.querySelector<HTMLElement>('[data-testid="footer"]')!;
      const destinations = document.querySelector<HTMLElement>('[data-testid="destinations"]')!;
      await vi.waitFor(() => expect(list.scrollHeight).toBeGreaterThan(list.clientHeight));
      list.scrollTop = 120;
      expect(list.scrollTop).toBeGreaterThan(0);
      expect(rows()).toHaveLength(20);
      expect(footer.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        list.getBoundingClientRect().bottom,
      );
      expect(destinations.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        footer.getBoundingClientRect().bottom,
      );
      expect(popup.bottom - destinations.getBoundingClientRect().bottom).toBeLessThanOrEqual(2);
    },
  );

  it("focuses the current row when opened from the keyboard and keeps it scrolled into view", async () => {
    const { tab, menu, rows } = mountPopover({ servers: 20, current: 15 });
    tab.focus();
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(menu()).not.toBeNull());
    await vi.waitFor(() => expect(document.activeElement).toBe(rows()[15]));
    const list = document.querySelector<HTMLElement>('[data-testid="list"]')!;
    await vi.waitFor(() => expect(list.scrollTop).toBeGreaterThan(0));
    const current = rows()[15]!.getBoundingClientRect();
    const viewport = list.getBoundingClientRect();
    expect(current.top).toBeGreaterThanOrEqual(viewport.top - 0.5);
    expect(current.bottom).toBeLessThanOrEqual(viewport.bottom + 0.5);
  });
});
