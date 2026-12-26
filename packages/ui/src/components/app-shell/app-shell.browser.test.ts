import { mount, type VueWrapper } from "@vue/test-utils";
import { page, userEvent } from "vitest/browser";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import { AppRailItem } from "../app-rail";
import { AppShellMainSlot, AppShellRoot, AppShellSidebarSlot, AppShellSidebarTrigger } from ".";

const mounted: VueWrapper[] = [];

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

function mountShell(options: { collapsible?: boolean; defaultOpen?: boolean; id?: string } = {}) {
  const collapsible = ref(options.collapsible ?? true);
  const defaultOpen = ref(options.defaultOpen ?? true);
  const opens: boolean[] = [];
  const Host = defineComponent({
    setup() {
      return () =>
        h("div", { "data-testid": "viewport", class: "relative" }, [
          h(
            AppShellRoot,
            {
              class: "h-[400px] w-[1000px]",
              sidebarCollapsible: collapsible.value,
              defaultSidebarOpen: defaultOpen.value,
              onSidebarOpenChange: (open: boolean) => opens.push(open),
            },
            {
              default: () => [
                h(
                  AppShellSidebarSlot,
                  {
                    class: "relative flex w-[240px]",
                    id: options.id,
                    "data-testid": "sidebar",
                  },
                  {
                    default: () => [
                      h("button", { type: "button", "data-testid": "sidebar-button" }, "Channel"),
                      h("div", {
                        "data-testid": "handle",
                        class: "absolute inset-y-0 -right-1.5 z-10 w-3",
                      }),
                    ],
                  },
                ),
                h("div", { class: "relative flex min-w-0 flex-1" }, [
                  h(
                    AppShellMainSlot,
                    { "data-testid": "main" },
                    {
                      default: () =>
                        h(AppShellSidebarTrigger, { "data-testid": "trigger" }, () => "icon"),
                    },
                  ),
                ]),
              ],
            },
          ),
          h("div", {
            "data-testid": "app-bar",
            class: "fixed left-[500px] top-[300px] z-40 h-10 w-40",
          }),
        ]);
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  const host = wrapper.element as HTMLElement;
  const query = <T extends HTMLElement = HTMLElement>(testId: string) =>
    host.querySelector<T>(`[data-testid="${testId}"]`)!;
  return {
    collapsible,
    defaultOpen,
    opens,
    root: host.querySelector<HTMLElement>("[data-slot=app-shell-root]")!,
    main: query("main"),
    sidebar: query("sidebar"),
    sidebarButton: query<HTMLButtonElement>("sidebar-button"),
    handle: query("handle"),
    trigger: () => query<HTMLButtonElement>("trigger"),
    appBar: query("app-bar"),
  };
}

describe("AppShell in a browser", () => {
  it("clips overflow, stacks an expanded sidebar handle above main, and preserves app-level bars", async () => {
    await page.viewport(1280, 800);
    const shell = mountShell();
    await nextTick();

    expect(getComputedStyle(shell.root).overflowX).toBe("clip");
    expect(getComputedStyle(shell.main).zIndex).toBe("auto");
    expect(shell.main.getBoundingClientRect().width).toBeGreaterThan(700);

    const appBar = shell.appBar.getBoundingClientRect();
    expect(document.elementFromPoint(appBar.left + appBar.width / 2, appBar.top + 20)).toBe(
      shell.appBar,
    );
    const handle = shell.handle.getBoundingClientRect();
    expect(document.elementFromPoint(handle.right - 2, handle.top + handle.height / 2)).toBe(
      shell.handle,
    );
  });

  it("collapses in one frame, marks the sidebar inert, and keeps the width variable current", async () => {
    const shell = mountShell();
    await vi.waitFor(() => {
      expect(shell.root.style.getPropertyValue("--app-shell-sidebar-width")).toBe("240px");
    });
    const trigger = shell.trigger();
    expect(trigger.getAttribute("aria-controls")).toBe(shell.sidebar.id);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.hasAttribute("aria-pressed")).toBe(false);

    await userEvent.click(trigger);
    await vi.waitFor(() => expect(shell.sidebar.getAttribute("aria-hidden")).toBe("true"));
    expect(shell.root.getAttribute("data-state")).toBe("collapsed");
    expect(shell.sidebar.inert).toBe(true);
    expect(shell.opens).toEqual([false]);
    expect(getComputedStyle(shell.sidebar).pointerEvents).toBe("none");
    expect(getComputedStyle(shell.sidebar).opacity).toBe("0");
    expect(shell.main.getAnimations()).toHaveLength(0);
    expect(shell.sidebar.getAnimations()).toHaveLength(0);

    shell.sidebarButton.focus();
    expect(document.activeElement).not.toBe(shell.sidebarButton);

    await userEvent.click(shell.trigger());
    await vi.waitFor(() => expect(shell.sidebar.getAttribute("aria-hidden")).toBeNull());
    expect(shell.sidebar.inert).toBe(false);
    expect(shell.opens).toEqual([false, true]);
  });

  it("observes sidebar width and rebinds when collapsibility becomes enabled", async () => {
    const width = ref(216);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            AppShellRoot,
            { sidebarCollapsible: true },
            {
              default: () => [
                h(AppShellSidebarSlot, { style: { width: `${width.value}px` } }, () => "Sidebar"),
                h(AppShellMainSlot, () => h(AppShellSidebarTrigger, () => "Toggle")),
              ],
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    const root = wrapper.element as HTMLElement;
    await vi.waitFor(() =>
      expect(root.style.getPropertyValue("--app-shell-sidebar-width")).toBe(`${width.value}px`),
    );

    width.value = 198;
    await nextTick();
    await vi.waitFor(() =>
      expect(root.style.getPropertyValue("--app-shell-sidebar-width")).toBe("198px"),
    );
  });

  it("keeps uncontrolled state independent of later defaultSidebarOpen changes", async () => {
    const shell = mountShell();
    await userEvent.click(shell.trigger());
    await vi.waitFor(() => expect(shell.root.getAttribute("data-state")).toBe("collapsed"));
    await userEvent.click(shell.trigger());
    await vi.waitFor(() => expect(shell.root.getAttribute("data-state")).toBe("expanded"));

    shell.defaultOpen.value = false;
    await nextTick();
    expect(shell.root.getAttribute("data-state")).toBe("expanded");
  });

  it("replaces PanelAction instead of layering its chrome onto an asChild render", async () => {
    const open = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            AppShellRoot,
            {
              sidebarCollapsible: true,
              sidebarOpen: open.value,
              onSidebarOpenChange: (next: boolean) => {
                open.value = next;
              },
            },
            {
              default: () => [
                h(AppShellSidebarSlot, () => "Sidebar"),
                h(AppShellMainSlot, () =>
                  h(
                    AppShellSidebarTrigger,
                    {
                      asChild: true,
                    },
                    {
                      default: () =>
                        h(
                          AppRailItem,
                          { "aria-label": "Sidebar toggle" },
                          { default: () => h("span", () => "T") },
                        ),
                    },
                  ),
                ),
              ],
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    const trigger = (wrapper.element as HTMLElement).querySelector<HTMLButtonElement>(
      '[data-slot="app-rail-item"]',
    )!;

    expect(trigger.classList.contains("size-(--rail-item)")).toBe(true);
    expect(trigger.className).not.toContain("--bar-button-size");
    expect(trigger.hasAttribute("data-icon-inset")).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    trigger.click();
    await nextTick();
    expect(open.value).toBe(false);
  });
});
