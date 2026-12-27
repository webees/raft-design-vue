import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import "../../styles.css";
import ContextMenu from "./ContextMenu.vue";
import ContextMenuContent from "./ContextMenuContent.vue";
import ContextMenuItem from "./ContextMenuItem.vue";
import ContextMenuPinnedFooter from "./ContextMenuPinnedFooter.vue";
import ContextMenuSubContent from "./ContextMenuSubContent.vue";
import ContextMenuSubmenuTrigger from "./ContextMenuSubmenuTrigger.vue";
import ContextMenuTrigger from "./ContextMenuTrigger.vue";
import { ContextMenuSubmenu } from "./parts";

const mounted: VueWrapper[] = [];
const LONG = "Move this conversation to the archived section of another server";

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.replaceChildren();
  for (const side of ["top", "start", "end"]) {
    document.documentElement.style.removeProperty(`--raft-frame-inset-${side}`);
  }
});

const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

async function settle() {
  await nextTick();
  await frame();
  await frame();
}

function mountRoot(render: () => ReturnType<typeof h>) {
  const Root = defineComponent({ render });
  const wrapper = mount(Root, { attachTo: document.body });
  mounted.push(wrapper);
  return wrapper;
}

function menu() {
  return document.body.querySelector<HTMLElement>('[data-slot="context-menu-content"]')!;
}

function item(name: string) {
  return Array.from(document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
    (element) => element.textContent?.trim() === name,
  )!;
}

async function rightClickAt(x: number, y: number) {
  const area = document.body.querySelector<HTMLElement>('[data-testid="area"]')!;
  area.dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      button: 2,
      clientX: x,
      clientY: y,
    }),
  );
  await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull());
  await settle();
}

type FinalFocus = boolean | HTMLElement | (() => boolean | HTMLElement | undefined);

async function closeAndCaptureFocus(buildFinalFocus: (target: HTMLElement) => FinalFocus) {
  const target = document.createElement("input");
  target.setAttribute("aria-label", "Final focus target");
  document.body.append(target);

  mountRoot(() =>
    h(
      ContextMenu,
      {},
      {
        default: () => [
          h(
            ContextMenuTrigger,
            { asChild: true, "data-testid": "area" },
            {
              default: () =>
                h("button", { type: "button", style: "position:fixed;inset:0" }, "Area"),
            },
          ),
          h(
            ContextMenuContent,
            { "aria-label": "Actions", finalFocus: buildFinalFocus(target) },
            { default: () => h(ContextMenuItem, {}, { default: () => "Rename" }) },
          ),
        ],
      },
    ),
  );
  await settle();
  const trigger = document.body.querySelector<HTMLButtonElement>("button")!;
  trigger.focus();
  await rightClickAt(20, 20);
  await userEvent.keyboard("{Escape}");
  await settle();

  const active = document.activeElement;
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.replaceChildren();
  return { active, target, trigger };
}

describe("ContextMenu browser behavior", () => {
  it("returns focus to the trigger by default when closing", async () => {
    const { active, trigger } = await closeAndCaptureFocus(() => true);
    expect(active).toBe(trigger);
  });

  it("can leave focus where it is on close", async () => {
    const { active, trigger } = await closeAndCaptureFocus(() => false);
    expect(active).not.toBe(trigger);
  });

  it("can move final focus to an element or a lazy target", async () => {
    const direct = await closeAndCaptureFocus((target) => target);
    expect(direct.active).toBe(direct.target);

    const lazy = await closeAndCaptureFocus((target) => () => target);
    expect(lazy.active).toBe(lazy.target);
  });

  it("caps a long menu to the viewport and keeps a pinned footer below the scrolling list", async () => {
    const names = Array.from({ length: 40 }, (_, index) => `Section ${index + 1}`);
    mountRoot(() =>
      h(
        ContextMenu,
        {},
        {
          default: () => [
            h(
              ContextMenuTrigger,
              {
                "data-testid": "area",
                style: "position:fixed;inset:0;display:block",
              },
              { default: () => "Area" },
            ),
            h(
              ContextMenuContent,
              { "aria-label": "Actions" },
              {
                default: () =>
                  Array.from({ length: 40 }, (_, index) =>
                    h(ContextMenuItem, {}, { default: () => names[index] }),
                  ).concat(
                    h(
                      ContextMenuPinnedFooter,
                      { "data-testid": "footer" },
                      { default: () => h(ContextMenuItem, {}, { default: () => "Edit list" }) },
                    ),
                  ),
              },
            ),
          ],
        },
      ),
    );
    await rightClickAt(40, 40);

    const scroller = menu().querySelector<HTMLElement>('[data-slot="context-menu-scroll"]')!;
    const footer = document.body.querySelector<HTMLElement>(
      '[data-slot="context-menu-pinned-footer"]',
    )!;
    expect(menu().getBoundingClientRect().left).toBeCloseTo(40, 0);
    expect(menu().getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight + 0.5);
    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    expect(scroller.contains(footer)).toBe(false);
    expect(menu().contains(footer)).toBe(true);

    await userEvent.keyboard("{End}");
    await settle();
    expect(document.activeElement).toBe(item("Edit list"));
    expect(footer.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      menu().getBoundingClientRect().bottom + 1,
    );
  });

  it("caps an item longer than the window and wraps it inside the menu", async () => {
    mountRoot(() =>
      h(
        ContextMenu,
        {},
        {
          default: () => [
            h(
              ContextMenuTrigger,
              {
                "data-testid": "area",
                style: "position:fixed;inset:0;display:block",
              },
              { default: () => "Area" },
            ),
            h(
              ContextMenuContent,
              { "aria-label": "Actions" },
              {
                default: () => [
                  h(ContextMenuItem, {}, { default: () => "Rename" }),
                  h(ContextMenuItem, {}, { default: () => LONG }),
                ],
              },
            ),
          ],
        },
      ),
    );
    await rightClickAt(window.innerWidth - 20, 40);

    const box = menu().getBoundingClientRect();
    const scroller = menu().querySelector<HTMLElement>('[data-slot="context-menu-scroll"]')!;
    expect(box.left).toBeGreaterThanOrEqual(4.5);
    expect(box.right).toBeLessThanOrEqual(window.innerWidth - 4.5);
    expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth + 1);
    expect(item(LONG).getBoundingClientRect().height).toBeGreaterThan(
      item("Rename").getBoundingClientRect().height,
    );
  });

  it("opens a submenu beside its item, level after reclaiming the popup inset", async () => {
    mountRoot(() =>
      h(
        ContextMenu,
        {},
        {
          default: () => [
            h(
              ContextMenuTrigger,
              {
                "data-testid": "area",
                style: "position:fixed;inset:0;display:block",
              },
              { default: () => "Area" },
            ),
            h(
              ContextMenuContent,
              { "aria-label": "Actions" },
              {
                default: () => [
                  h(ContextMenuItem, {}, { default: () => "Rename" }),
                  h(
                    ContextMenuSubmenu,
                    {},
                    {
                      default: () => [
                        h(
                          ContextMenuSubmenuTrigger,
                          { "data-testid": "more" },
                          { default: () => "Move to" },
                        ),
                        h(
                          ContextMenuSubContent,
                          { "aria-label": "Move to", "data-testid": "submenu" },
                          {
                            default: () =>
                              Array.from({ length: 6 }, (_, index) =>
                                h(ContextMenuItem, {}, { default: () => `Section ${index + 1}` }),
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
    await rightClickAt(40, 40);
    await userEvent.keyboard("{ArrowDown}");
    await settle();
    const subTrigger = document.body.querySelector<HTMLElement>(
      '[data-slot="context-menu-submenu-trigger"]',
    )!;
    subTrigger.focus();
    await userEvent.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(document.body.querySelectorAll('[role="menu"]').length).toBe(2));
    await settle();

    const submenu = document.body.querySelector<HTMLElement>('[data-testid="submenu"]')!;
    const itemBox = subTrigger.getBoundingClientRect();
    const submenuBox = submenu.getBoundingClientRect();
    expect(["right", "left", "inline-end", "inline-start"]).toContain(
      submenu.getAttribute("data-side") ?? submenu.parentElement?.getAttribute("data-side"),
    );
    expect(Math.abs(submenuBox.top - (itemBox.top - 4))).toBeLessThanOrEqual(1);
    expect(submenuBox.left).toBeGreaterThanOrEqual(0);
    expect(submenuBox.right).toBeLessThanOrEqual(window.innerWidth + 0.5);
  });

  it("keeps frame-inset clearance only inside the window's title band", async () => {
    document.documentElement.style.setProperty("--raft-frame-inset-start", "95px");
    document.documentElement.style.setProperty("--raft-frame-inset-top", "28px");
    mountRoot(() =>
      h(
        ContextMenu,
        {},
        {
          default: () => [
            h(
              ContextMenuTrigger,
              {
                "data-testid": "area",
                style: "position:fixed;inset:0;display:block",
              },
              { default: () => "Area" },
            ),
            h(
              ContextMenuContent,
              { "aria-label": "Actions" },
              {
                default: () => [
                  h(ContextMenuItem, {}, { default: () => "Copy" }),
                  h(ContextMenuItem, {}, { default: () => "Reply" }),
                ],
              },
            ),
          ],
        },
      ),
    );
    await rightClickAt(15, 258);
    expect(menu().getBoundingClientRect().left).toBeCloseTo(15, 0);

    for (const wrapper of mounted.splice(0)) wrapper.unmount();
    document.body.replaceChildren();
    mountRoot(() =>
      h(
        ContextMenu,
        {},
        {
          default: () => [
            h(
              ContextMenuTrigger,
              {
                "data-testid": "area",
                style: "position:fixed;inset:0;display:block",
              },
              { default: () => "Area" },
            ),
            h(
              ContextMenuContent,
              { "aria-label": "Actions" },
              {
                default: () => [
                  h(ContextMenuItem, {}, { default: () => "Copy" }),
                  h(ContextMenuItem, {}, { default: () => "Reply" }),
                ],
              },
            ),
          ],
        },
      ),
    );
    await rightClickAt(15, 10);
    const cornerBox = menu().getBoundingClientRect();
    expect(cornerBox.left).toBeGreaterThanOrEqual(95 + 8 - 0.5);
    expect(cornerBox.top).toBeGreaterThanOrEqual(28 + 8 - 0.5);

    for (const wrapper of mounted.splice(0)) wrapper.unmount();
    document.body.replaceChildren();
    mountRoot(() =>
      h(
        ContextMenu,
        {},
        {
          default: () => [
            h(
              ContextMenuTrigger,
              {
                "data-testid": "area",
                style: "position:fixed;inset:0;display:block",
              },
              { default: () => "Area" },
            ),
            h(
              ContextMenuContent,
              { "aria-label": "Actions" },
              {
                default: () => [
                  h(ContextMenuItem, {}, { default: () => "Copy" }),
                  h(ContextMenuItem, {}, { default: () => "Reply" }),
                ],
              },
            ),
          ],
        },
      ),
    );
    await rightClickAt(400, 10);
    expect(menu().getBoundingClientRect().top).toBeGreaterThanOrEqual(28 + 8 - 0.5);
  });
});
