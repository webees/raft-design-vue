import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref } from "vue";

import "../../styles.css";
import Drawer from "./Drawer.vue";
import DrawerBody from "./DrawerBody.vue";
import DrawerClose from "./DrawerClose.vue";
import DrawerContent from "./DrawerContent.vue";
import { DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "./parts";
import { helperText } from "../../lib/helper-text";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

const popup = () => document.body.querySelector<HTMLElement>("[data-slot=drawer-popup]");

describe("Drawer in a browser", () => {
  it("traps focus, exposes the swipe handle, and restores focus on Escape", async () => {
    const open = ref(false);
    const changes: boolean[] = [];
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              Drawer,
              {
                open: open.value,
                "onUpdate:open": (value: boolean) => {
                  open.value = value;
                  changes.push(value);
                },
              },
              {
                default: () => [
                  h(DrawerTrigger, null, { default: () => "Open drawer" }),
                  h(DrawerContent, null, {
                    default: () => [
                      h(DrawerHeader, null, {
                        default: () => [
                          h(DrawerTitle, null, { default: () => "Drawer title" }),
                          h(DrawerClose, { "aria-label": "Close drawer" }),
                        ],
                      }),
                      h(DrawerBody, null, {
                        default: () => [
                          h(DrawerDescription, null, {
                            default: () =>
                              h(
                                helperText("Drawer details", {
                                  why: "consequence",
                                  about: "drawer",
                                }),
                              ),
                          }),
                          h("button", { type: "button", id: "drawer-last" }, "Continue"),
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
    const trigger = document.body.querySelector<HTMLButtonElement>("[data-slot=drawer-trigger]")!;

    await userEvent.click(trigger);
    await vi.waitFor(() => {
      expect(popup()).not.toBeNull();
      expect(popup()?.contains(document.activeElement)).toBe(true);
    });
    expect(open.value).toBe(true);
    expect(changes).toEqual([true]);
    expect(popup()!.querySelector("[data-slot=drawer-swipe-handle]")).not.toBeNull();

    const close = popup()!.querySelector<HTMLButtonElement>('[aria-label="Close drawer"]')!;
    popup()!.querySelector<HTMLButtonElement>("#drawer-last")!.focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(close);

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(popup()).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
    expect(open.value).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it("honours direct initial and final focus elements", async () => {
    const open = ref(false);
    const initial = ref<HTMLButtonElement | null>(null);
    const final = ref<HTMLButtonElement | null>(null);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => [
            h("button", { ref: initial, type: "button" }, "Initial drawer target"),
            h(
              Drawer,
              {
                open: open.value,
                "onUpdate:open": (value: boolean) => {
                  open.value = value;
                },
              },
              {
                default: () => [
                  h(DrawerTrigger, null, { default: () => "Open focused drawer" }),
                  h(
                    DrawerContent,
                    { initialFocus: initial.value, finalFocus: final.value },
                    {
                      default: () => [
                        h(DrawerHeader, null, {
                          default: () => h(DrawerTitle, null, { default: () => "Focus targets" }),
                        }),
                        h(DrawerDescription, null, {
                          default: () =>
                            h(
                              helperText("Choose where focus returns.", {
                                why: "consequence",
                                about: "focus",
                              }),
                            ),
                        }),
                      ],
                    },
                  ),
                ],
              },
            ),
            h("button", { ref: final, type: "button" }, "Final drawer target"),
          ];
        },
      }),
      { attachTo: document.body },
    );
    mounted.push(wrapper);

    await userEvent.click(
      document.body.querySelector<HTMLButtonElement>("[data-slot=drawer-trigger]")!,
    );
    await vi.waitFor(() => expect(document.activeElement).toBe(initial.value));
    expect(popup()).not.toBeNull();
    popup()?.style.setProperty("transition-duration", "5s");

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(document.activeElement).toBe(final.value));
    expect(popup()).not.toBeNull();
  });

  it("omits the scrim in non-modal mode", async () => {
    mounted.push(
      mount(Drawer, {
        props: { open: true, modal: false },
        slots: {
          default: () =>
            h(DrawerContent, null, {
              default: () => [
                h(DrawerHeader, null, {
                  default: () => h(DrawerTitle, null, { default: () => "Non-modal drawer" }),
                }),
                h(DrawerDescription, null, {
                  default: () =>
                    h(
                      helperText("Drawer details.", {
                        why: "consequence",
                        about: "drawer",
                      }),
                    ),
                }),
              ],
            }),
        },
        attachTo: document.body,
      }),
    );
    await vi.waitFor(() => expect(popup()).not.toBeNull());
    expect(document.body.querySelector("[data-slot=drawer-overlay]")).toBeNull();
  });
});
