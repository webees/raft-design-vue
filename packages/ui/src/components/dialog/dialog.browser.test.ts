import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref } from "vue";

import "../../styles.css";
import Dialog from "./Dialog.vue";
import DialogBody from "./DialogBody.vue";
import DialogClose from "./DialogClose.vue";
import DialogContent from "./DialogContent.vue";
import { DialogDescription, DialogTrigger } from "./parts";
import DialogHeader from "./DialogHeader.vue";
import DialogSheetContent from "./DialogSheetContent.vue";
import DialogTitle from "./DialogTitle.vue";
import { helperText } from "../../lib/helper-text";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

const dialog = () => document.body.querySelector<HTMLElement>("[role=dialog]");

const mountBasicDialog = () => {
  const open = ref(false);
  const changes: boolean[] = [];
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(
            Dialog,
            {
              open: open.value,
              "onUpdate:open": (value: boolean) => {
                open.value = value;
                changes.push(value);
              },
            },
            {
              default: () => [
                h(DialogTrigger, null, { default: () => "Open dialog" }),
                h(DialogContent, null, {
                  default: () => [
                    h(DialogHeader, null, {
                      default: () => [
                        h(DialogTitle, null, { default: () => "Edit profile" }),
                        h(DialogClose, { "aria-label": "Close dialog" }),
                      ],
                    }),
                    h(DialogDescription, null, {
                      default: () =>
                        h(
                          helperText("Update your details.", {
                            why: "consequence",
                            about: "profile",
                          }),
                        ),
                    }),
                    h(DialogBody, null, {
                      default: () => [
                        h("input", { "aria-label": "Display name" }),
                        h("button", { type: "button", id: "last-action" }, "Save"),
                      ],
                    }),
                  ],
                }),
              ],
            },
          );
      },
    }),
    { attachTo: document.body },
  );
  mounted.push(wrapper);
  return {
    changes,
    open,
    trigger: document.body.querySelector<HTMLButtonElement>("[data-slot=dialog-trigger]")!,
  };
};

describe("Dialog in a browser", () => {
  it("traps focus, closes on Escape, and restores focus to the trigger", async () => {
    const { changes, open, trigger } = mountBasicDialog();

    await userEvent.click(trigger);
    await vi.waitFor(() => {
      expect(dialog()).not.toBeNull();
      expect(dialog()?.contains(document.activeElement)).toBe(true);
    });
    expect(open.value).toBe(true);
    expect(changes).toEqual([true]);

    const close = dialog()!.querySelector<HTMLButtonElement>('[aria-label="Close dialog"]')!;
    const last = dialog()!.querySelector<HTMLButtonElement>("#last-action")!;
    last.focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(close);

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(dialog()).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
    expect(open.value).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it("honours explicit initial and final focus targets", async () => {
    const open = ref(false);
    const initial = ref<HTMLInputElement | null>(null);
    const final = ref<HTMLButtonElement | null>(null);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => [
            h(
              Dialog,
              {
                open: open.value,
                "onUpdate:open": (value: boolean) => {
                  open.value = value;
                },
              },
              {
                default: () => [
                  h(DialogTrigger, null, { default: () => "Open focused dialog" }),
                  h(
                    DialogContent,
                    { initialFocus: () => initial.value, finalFocus: () => final.value },
                    {
                      default: () => [
                        h(DialogHeader, null, {
                          default: () => h(DialogTitle, null, { default: () => "Focus targets" }),
                        }),
                        h(DialogDescription, null, {
                          default: () =>
                            h(
                              helperText("Choose where focus returns.", {
                                why: "consequence",
                                about: "focus",
                              }),
                            ),
                        }),
                        h("input", { ref: initial, "aria-label": "Initial target" }),
                      ],
                    },
                  ),
                ],
              },
            ),
            h("button", { ref: final, type: "button" }, "External target"),
          ];
        },
      }),
      { attachTo: document.body },
    );
    mounted.push(wrapper);

    await userEvent.click(
      document.body.querySelector<HTMLButtonElement>("[data-slot=dialog-trigger]")!,
    );
    await vi.waitFor(() => expect(document.activeElement).toBe(initial.value));

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(document.activeElement).toBe(final.value));
  });

  it("ignores taps on the scrim above a phone sheet while Escape still closes it", async () => {
    const open = ref(true);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              Dialog,
              {
                open: open.value,
                "onUpdate:open": (value: boolean) => {
                  open.value = value;
                },
              },
              {
                default: () =>
                  h(
                    DialogSheetContent,
                    { sheet: true },
                    {
                      default: () => [
                        h(DialogHeader, null, {
                          default: () => [
                            h(DialogTitle, null, { default: () => "Sheet title" }),
                            h(DialogClose, { "aria-label": "Close sheet" }),
                          ],
                        }),
                        h(DialogDescription, null, {
                          default: () =>
                            h(
                              helperText("Sheet details.", {
                                why: "consequence",
                                about: "sheet",
                              }),
                            ),
                        }),
                        h("button", { type: "button" }, "Sheet action"),
                      ],
                    },
                  ),
              },
            );
        },
      }),
      { attachTo: document.body },
    );
    mounted.push(wrapper);
    await vi.waitFor(() => expect(dialog()?.hasAttribute("data-sheet")).toBe(true));

    const scrim = document.body.querySelector<HTMLElement>("[data-slot=dialog-overlay]")!;
    const target = document.elementFromPoint(8, 8);
    expect(target instanceof HTMLElement && scrim.contains(target)).toBe(true);

    await userEvent.click(target as HTMLElement);
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(open.value).toBe(true);
    expect(dialog()).not.toBeNull();

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(dialog()).toBeNull());
    expect(open.value).toBe(false);
  });
});
