import axe from "axe-core";
import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import "../styles.css";
import Button from "../components/button/Button.vue";
import Checkbox from "../components/checkbox/Checkbox.vue";
import Dialog from "../components/dialog/Dialog.vue";
import DialogClose from "../components/dialog/DialogClose.vue";
import DialogContent from "../components/dialog/DialogContent.vue";
import DialogTitle from "../components/dialog/DialogTitle.vue";
import { DialogDescription } from "../components/dialog/parts";
import DropdownMenu from "../components/dropdown-menu/DropdownMenu.vue";
import DropdownMenuContent from "../components/dropdown-menu/DropdownMenuContent.vue";
import DropdownMenuItem from "../components/dropdown-menu/DropdownMenuItem.vue";
import DropdownMenuTrigger from "../components/dropdown-menu/DropdownMenuTrigger.vue";
import Field from "../components/field/Field.vue";
import FieldControl from "../components/field/FieldControl.vue";
import FieldDescription from "../components/field/FieldDescription.vue";
import FieldLabel from "../components/field/FieldLabel.vue";
import { Popover } from "../components/popover/Popover";
import PopoverContent from "../components/popover/PopoverContent.vue";
import PopoverTrigger from "../components/popover/PopoverTrigger.vue";
import Select from "../components/select/Select.vue";
import SelectContent from "../components/select/SelectContent.vue";
import SelectItem from "../components/select/SelectItem.vue";
import SelectItemText from "../components/select/SelectItemText.vue";
import SelectTrigger from "../components/select/SelectTrigger.vue";
import SelectValue from "../components/select/SelectValue.vue";
import SelectViewport from "../components/select/SelectViewport.vue";
import Switch from "../components/switch/Switch.vue";
import Tabs from "../components/tabs/Tabs.vue";
import TabsList from "../components/tabs/TabsList.vue";
import TabsPanel from "../components/tabs/TabsPanel.vue";
import TabsTab from "../components/tabs/TabsTab.vue";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
  document.documentElement.className = "";
});

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const emptyAxViolations = async (root: Element = document.body) => {
  await nextTick();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await nextTick();
  const results = await axe.run(root, {
    runOnly: { type: "tag", values: WCAG_TAGS },
  });
  return results.violations.map((violation) => ({
    id: violation.id,
    nodes: violation.nodes.map((node) => ({
      target: node.target,
      html: node.html,
      summary: node.failureSummary,
    })),
  }));
};

const FormAndNavigationSample = defineComponent({
  setup() {
    return () =>
      h("main", [
        h("h1", "Accessibility sample"),
        h("section", { "aria-labelledby": "actions-heading" }, [
          h("h2", { id: "actions-heading" }, "Actions"),
          h(Button, { variant: "default" }, { default: () => "Save" }),
          h(
            Button,
            { variant: "outline", "aria-label": "Add item" },
            { default: () => h("span", { "aria-hidden": "true" }, "+") },
          ),
        ]),
        h("section", { "aria-labelledby": "form-heading" }, [
          h("h2", { id: "form-heading" }, "Form"),
          h(
            Field,
            { id: "email" },
            {
              default: () => [
                h(FieldLabel, null, { default: () => "Email" }),
                h(FieldControl, { type: "email" }),
                h(FieldDescription, null, { default: () => "We never share it." }),
              ],
            },
          ),
          h("div", { style: "display: flex; gap: 24px; padding: 12px" }, [
            h(Checkbox, { "aria-label": "Accept terms", modelValue: false }),
            h(Switch, { "aria-label": "Notifications", modelValue: false }),
          ]),
        ]),
        h("section", { "aria-labelledby": "tabs-heading" }, [
          h("h2", { id: "tabs-heading" }, "Workspace views"),
          h(
            Tabs,
            { defaultValue: "chat" },
            {
              default: () => [
                h(
                  TabsList,
                  { ariaLabel: "Views" },
                  {
                    default: () => [
                      h(TabsTab, { value: "chat" }, { default: () => "Chat" }),
                      h(TabsTab, { value: "tasks" }, { default: () => "Tasks" }),
                    ],
                  },
                ),
                h(TabsPanel, { value: "chat" }, { default: () => "Chat panel" }),
                h(TabsPanel, { value: "tasks" }, { default: () => "Tasks panel" }),
              ],
            },
          ),
        ]),
      ]);
  },
});

describe("accessibility automation", () => {
  it("finds no WCAG A/AA violations in a representative form and navigation sample", async () => {
    const wrapper = mount(FormAndNavigationSample, { attachTo: document.body });
    mounted.push(wrapper);

    expect(await emptyAxViolations()).toEqual([]);
  });

  it("finds no WCAG A/AA violations in the sample in dark mode", async () => {
    document.documentElement.classList.add("dark");
    const wrapper = mount(FormAndNavigationSample, { attachTo: document.body });
    mounted.push(wrapper);

    expect(await emptyAxViolations()).toEqual([]);
  });

  it("finds no WCAG A/AA violations in an open dialog", async () => {
    const Sample = defineComponent({
      setup() {
        return () =>
          h("main", [
            h("h1", "Dialog sample"),
            h(
              Dialog,
              { open: true },
              {
                default: () => [
                  h(DialogContent, {
                    portal: false,
                    overlay: false,
                    default: () => [
                      h(DialogTitle, null, { default: () => "Edit profile" }),
                      h(DialogDescription, null, {
                        default: () => "Update the name shown to your team.",
                      }),
                      h(DialogClose, { "aria-label": "Close dialog" }),
                    ],
                  }),
                ],
              },
            ),
          ]);
      },
    });
    const wrapper = mount(Sample, { attachTo: document.body });
    mounted.push(wrapper);

    expect(await emptyAxViolations()).toEqual([]);
  });

  it("finds no WCAG A/AA violations in an open dropdown menu", async () => {
    const Sample = defineComponent({
      setup() {
        return () =>
          h("main", [
            h("h1", "Menu sample"),
            h(
              DropdownMenu,
              {},
              {
                default: () => [
                  h(DropdownMenuTrigger, null, { default: () => "Actions" }),
                  h(
                    DropdownMenuContent,
                    { "aria-label": "Actions" },
                    {
                      default: () => [
                        h(DropdownMenuItem, null, { default: () => "Rename" }),
                        h(DropdownMenuItem, null, { default: () => "Delete" }),
                      ],
                    },
                  ),
                ],
              },
            ),
          ]);
      },
    });
    const wrapper = mount(Sample, { attachTo: document.body });
    mounted.push(wrapper);
    const trigger = document.body.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-trigger"]',
    )!;
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull());

    const menu = document.body.querySelector<HTMLElement>('[role="menu"]')!;
    const appRoot = document.body.querySelector<HTMLElement>("[data-v-app]")!;

    // Reka hides the rest of the app with aria-hidden while a modal menu is open and
    // traps focus inside the menu. aria-modal is not allowed on role=menu, so axe
    // cannot tell the background is unreachable and reports aria-hidden-focus on the
    // hidden app root. Assert the modal contract directly, then scan the menu tree.
    expect(appRoot.getAttribute("aria-hidden")).toBe("true");
    expect(menu.contains(document.activeElement)).toBe(true);
    expect(await emptyAxViolations(menu)).toEqual([]);
  });

  it("finds no WCAG A/AA violations in an open select listbox", async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h("div", { style: "margin: 120px; width: 240px" }, [
              h(
                Select,
                { modelValue: "apple", items: { apple: "Apple", banana: "Banana" } },
                {
                  default: () => [
                    h(
                      SelectTrigger,
                      { "aria-label": "Fruit" },
                      { default: () => [h(SelectValue)] },
                    ),
                    h(SelectContent, null, {
                      default: () =>
                        h(SelectViewport, null, {
                          default: () => [
                            h(
                              SelectItem,
                              { value: "apple" },
                              {
                                default: () => h(SelectItemText, null, { default: () => "Apple" }),
                              },
                            ),
                            h(
                              SelectItem,
                              { value: "banana" },
                              {
                                default: () => h(SelectItemText, null, { default: () => "Banana" }),
                              },
                            ),
                          ],
                        }),
                    }),
                  ],
                },
              ),
            ]);
        },
      }),
      { attachTo: document.body },
    );
    mounted.push(wrapper);

    const trigger = document.body.querySelector<HTMLButtonElement>("[role=combobox]")!;
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(document.body.querySelector("[role=listbox]")).not.toBeNull());

    const content = document.body.querySelector<HTMLElement>("[data-slot=select-content]")!;
    const appRoot = document.body.querySelector<HTMLElement>("[data-v-app]")!;

    // Reka hides the rest of the app while the modal listbox is open; role=listbox
    // cannot carry aria-modal, so axe reports aria-hidden-focus on the hidden app
    // root. Assert the modal layer and focus placement, then scan the listbox tree.
    expect(appRoot.getAttribute("aria-hidden")).toBe("true");
    expect(content.contains(document.activeElement)).toBe(true);
    expect(await emptyAxViolations(content)).toEqual([]);
  });

  it("finds no WCAG A/AA violations in an open popover", async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(Popover, null, {
              default: () => [
                h(PopoverTrigger, null, { default: () => "Details" }),
                h(
                  PopoverContent,
                  { "aria-label": "Details" },
                  { default: () => h("p", null, "Popover body") },
                ),
              ],
            });
        },
      }),
      { attachTo: document.body },
    );
    mounted.push(wrapper);

    const trigger = document.body.querySelector<HTMLButtonElement>("[data-slot=popover-trigger]")!;
    await userEvent.click(trigger);
    await vi.waitFor(() =>
      expect(document.body.querySelector("[data-slot=popover-content]")).not.toBeNull(),
    );

    expect(await emptyAxViolations()).toEqual([]);
  });

  it("extends the 20px checkbox and switch to at least a 24px pointer target", () => {
    const Sample = defineComponent({
      setup() {
        return () =>
          h("div", { style: "display: flex; gap: 24px; padding: 12px" }, [
            h(Checkbox, { "aria-label": "Accept terms", modelValue: false }),
            h(Switch, { "aria-label": "Notifications", modelValue: false }),
          ]);
      },
    });
    const wrapper = mount(Sample, { attachTo: document.body });
    mounted.push(wrapper);
    for (const slot of ["checkbox", "switch"]) {
      const control = document.body.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
      expect(control).not.toBeNull();
      if (!control) continue;
      const rect = control.getBoundingClientRect();
      const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      for (const [dx, dy] of [
        [12, 12],
        [-12, 12],
        [12, -12],
        [-12, -12],
      ] as const) {
        expect(document.elementFromPoint(center.x + dx, center.y + dy)).toBe(control);
      }
    }
  });
});
