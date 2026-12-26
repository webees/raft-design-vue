import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuCheckboxItem from "./DropdownMenuCheckboxItem.vue";
import DropdownMenuContent from "./DropdownMenuContent.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuPinnedFooter from "./DropdownMenuPinnedFooter.vue";
import { DropdownMenuRadioGroup } from "./parts";
import DropdownMenuRadioItem from "./DropdownMenuRadioItem.vue";
import DropdownMenuSub from "./DropdownMenuSub.vue";
import DropdownMenuSubContent from "./DropdownMenuSubContent.vue";
import DropdownMenuSubTrigger from "./DropdownMenuSubTrigger.vue";
import DropdownMenuTrigger from "./DropdownMenuTrigger.vue";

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
  return document.body.querySelector<HTMLElement>('[data-slot="dropdown-menu-content"]')!;
}

function item(name: string) {
  return Array.from(document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
    (element) => element.textContent?.trim() === name,
  )!;
}

function option(name: string) {
  return Array.from(document.body.querySelectorAll<HTMLElement>('[role^="menuitem"]')).find(
    (element) => element.textContent?.trim() === name,
  )!;
}

describe("DropdownMenu browser behavior", () => {
  it("opens six pixels below its trigger and restores trigger focus on Escape", async () => {
    mountRoot(() =>
      h(
        "div",
        { style: "padding:40px" },
        h(
          DropdownMenu,
          {},
          {
            default: () => [
              h(DropdownMenuTrigger, {}, { default: () => "Actions" }),
              h(
                DropdownMenuContent,
                { "aria-label": "Actions" },
                {
                  default: () => [
                    h(DropdownMenuItem, {}, { default: () => "Rename" }),
                    h(DropdownMenuItem, {}, { default: () => "Delete" }),
                  ],
                },
              ),
            ],
          },
        ),
      ),
    );
    const trigger = document.body.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-trigger"]',
    )!;
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull());
    await settle();

    const triggerBox = trigger.getBoundingClientRect();
    const menuBox = menu().getBoundingClientRect();
    expect(menuBox.top - triggerBox.bottom).toBeCloseTo(6, 0);
    expect(document.activeElement?.textContent?.trim()).toBe("Rename");

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it("updates checkbox and radio state and moves by typeahead", async () => {
    const checked = ref(false);
    const color = ref("alpha");
    const changed = vi.fn();
    const selected = vi.fn();
    mountRoot(() =>
      h(
        DropdownMenu,
        {},
        {
          default: () => [
            h(DropdownMenuTrigger, {}, { default: () => "View" }),
            h(
              DropdownMenuContent,
              { "aria-label": "View" },
              {
                default: () => [
                  h(
                    DropdownMenuCheckboxItem,
                    {
                      modelValue: checked.value,
                      "onUpdate:modelValue": (value: boolean | "indeterminate") => {
                        checked.value = value === true;
                        changed(value);
                      },
                    },
                    { default: () => "Grid" },
                  ),
                  h(
                    DropdownMenuRadioGroup,
                    {
                      modelValue: color.value,
                      "onUpdate:modelValue": (value: string) => {
                        color.value = value;
                        selected(value);
                      },
                    },
                    {
                      default: () => [
                        h(DropdownMenuRadioItem, { value: "alpha" }, { default: () => "Alpha" }),
                        h(DropdownMenuRadioItem, { value: "beta" }, { default: () => "Beta" }),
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
    const trigger = document.body.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-trigger"]',
    )!;
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull());
    await settle();

    await userEvent.keyboard("{Space}");
    await vi.waitFor(() => expect(changed).toHaveBeenCalledWith(true));
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).toBeNull());
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull());
    await settle();
    expect(option("Grid").getAttribute("aria-checked")).toBe("true");
    expect(option("Grid").getAttribute("data-state")).toBe("checked");

    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(option("Alpha"));
    await userEvent.keyboard("b");
    expect(document.activeElement).toBe(option("Beta"));
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(selected).toHaveBeenCalledWith("beta"));
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).toBeNull());
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull());
    await settle();
    expect(option("Beta").getAttribute("aria-checked")).toBe("true");
    expect(option("Alpha").getAttribute("aria-checked")).toBe("false");
  });

  it("caps a long menu to the viewport and keeps a pinned footer below the scrolling list", async () => {
    const names = Array.from({ length: 40 }, (_, index) => `Section ${index + 1}`);
    mountRoot(() =>
      h(
        "div",
        { style: "position:fixed;top:20px;left:20px" },
        h(
          DropdownMenu,
          {},
          {
            default: () => [
              h(DropdownMenuTrigger, {}, { default: () => "Move to" }),
              h(
                DropdownMenuContent,
                { "aria-label": "Move to" },
                {
                  default: () => [
                    ...names.map((name) => h(DropdownMenuItem, {}, { default: () => name })),
                    h(
                      DropdownMenuPinnedFooter,
                      { "data-testid": "footer" },
                      {
                        default: () => h(DropdownMenuItem, {}, { default: () => "Edit list" }),
                      },
                    ),
                  ],
                },
              ),
            ],
          },
        ),
      ),
    );
    const trigger = document.body.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-trigger"]',
    )!;
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull());
    await settle();

    const scroller = menu().querySelector<HTMLElement>('[data-slot="dropdown-menu-scroll"]')!;
    const footer = document.body.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-pinned-footer"]',
    )!;
    expect(menu().getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight + 0.5);
    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    expect(scroller.contains(footer)).toBe(false);
    expect(menu().contains(footer)).toBe(true);

    await userEvent.keyboard("{End}");
    await settle();
    expect(document.activeElement).toBe(item("Edit list"));
    const footerBox = footer.getBoundingClientRect();
    expect(footerBox.top).toBeGreaterThanOrEqual(scroller.getBoundingClientRect().bottom - 1);
    expect(footerBox.bottom).toBeLessThanOrEqual(menu().getBoundingClientRect().bottom + 1);
  });

  it("caps an item longer than the window and wraps it inside the menu", async () => {
    mountRoot(() =>
      h(
        "div",
        { style: "position:fixed;top:20px;right:20px" },
        h(
          DropdownMenu,
          {},
          {
            default: () => [
              h(DropdownMenuTrigger, {}, { default: () => "Actions" }),
              h(
                DropdownMenuContent,
                { "aria-label": "Actions" },
                {
                  default: () => [
                    h(DropdownMenuItem, {}, { default: () => "Rename" }),
                    h(DropdownMenuItem, {}, { default: () => LONG }),
                  ],
                },
              ),
            ],
          },
        ),
      ),
    );
    const trigger = document.body.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-trigger"]',
    )!;
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull());
    await settle();

    const box = menu().getBoundingClientRect();
    const scroller = menu().querySelector<HTMLElement>('[data-slot="dropdown-menu-scroll"]')!;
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
        "div",
        { style: "position:fixed;top:40px;left:20px" },
        h(
          DropdownMenu,
          {},
          {
            default: () => [
              h(DropdownMenuTrigger, {}, { default: () => "Actions" }),
              h(
                DropdownMenuContent,
                { "aria-label": "Actions" },
                {
                  default: () => [
                    h(DropdownMenuItem, {}, { default: () => "Rename" }),
                    h(
                      DropdownMenuSub,
                      {},
                      {
                        default: () => [
                          h(
                            DropdownMenuSubTrigger,
                            { "data-testid": "more" },
                            { default: () => "Move to" },
                          ),
                          h(
                            DropdownMenuSubContent,
                            { "aria-label": "Move to", "data-testid": "submenu" },
                            {
                              default: () =>
                                Array.from({ length: 6 }, (_, index) =>
                                  h(
                                    DropdownMenuItem,
                                    {},
                                    { default: () => `Section ${index + 1}` },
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
      ),
    );
    const trigger = document.body.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-trigger"]',
    )!;
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull());
    await settle();

    const subTrigger = document.body.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-submenu-trigger"]',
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

  it("draws a pinned footer from the menu's first frame without moving the menu", async () => {
    mountRoot(() =>
      h(
        "div",
        { style: "position:fixed;bottom:20px;left:100px" },
        h(
          DropdownMenu,
          {},
          {
            default: () => [
              h(DropdownMenuTrigger, {}, { default: () => "Move to" }),
              h(
                DropdownMenuContent,
                { side: "top", "aria-label": "Move to" },
                {
                  default: () => [
                    ...Array.from({ length: 6 }, (_, index) =>
                      h(DropdownMenuItem, {}, { default: () => `Section ${index + 1}` }),
                    ),
                    h(
                      DropdownMenuPinnedFooter,
                      { "data-testid": "footer" },
                      {
                        default: () => h(DropdownMenuItem, {}, { default: () => "Edit list" }),
                      },
                    ),
                  ],
                },
              ),
            ],
          },
        ),
      ),
    );
    const frames: { footer: boolean; top: number; bottom: number }[] = [];
    const done = new Promise<void>((resolve) => {
      const observer = new MutationObserver(() => {
        if (!document.body.querySelector('[data-slot="dropdown-menu-content"]')) return;
        observer.disconnect();
        const tick = () => {
          const box = menu().getBoundingClientRect();
          frames.push({
            footer:
              document.body.querySelector('[data-slot="dropdown-menu-pinned-footer"]') !== null,
            top: box.top,
            bottom: box.bottom,
          });
          if (frames.length < 8) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
    const trigger = document.body.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-trigger"]',
    )!;
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await done;
    const first = frames[0]!;
    expect(first.footer).toBe(true);
    for (const frame of frames) expect(frame).toEqual({ ...first, footer: true });
    expect(first.bottom).toBeLessThanOrEqual(trigger.getBoundingClientRect().top + 0.5);
  });
});
