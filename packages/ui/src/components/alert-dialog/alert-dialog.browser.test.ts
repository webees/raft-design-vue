import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import AlertDialog from "./AlertDialog.vue";
import AlertDialogAction from "./AlertDialogAction.vue";
import AlertDialogCancel from "./AlertDialogCancel.vue";
import AlertDialogContent from "./AlertDialogContent.vue";
import { AlertDialogDescription, AlertDialogTitle } from "./parts";
import { helperText } from "../../lib/helper-text";

const mounted: VueWrapper[] = [];

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.replaceChildren();
});

describe("AlertDialog focus policy", () => {
  it("leaves focus outside when initialFocus is false", async () => {
    const open = ref(false);
    const trigger = ref<HTMLButtonElement | null>(null);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h("div", [
              h(
                "button",
                {
                  ref: trigger,
                  onClick: () => {
                    open.value = true;
                  },
                },
                "Open",
              ),
              h(
                AlertDialog,
                {
                  open: open.value,
                  modal: false,
                  "onUpdate:open": (value: boolean) => {
                    open.value = value;
                  },
                },
                {
                  default: () =>
                    h(
                      AlertDialogContent,
                      { initialFocus: false },
                      {
                        default: () => [
                          h(AlertDialogTitle, null, { default: () => "Delete workspace?" }),
                          h(AlertDialogDescription, null, {
                            default: () =>
                              helperText("This action cannot be undone.", {
                                why: "consequence",
                                about: "delete",
                              }),
                          }),
                          h(AlertDialogCancel, null, { default: () => "Cancel" }),
                          h(AlertDialogAction, null, { default: () => "Delete" }),
                        ],
                      },
                    ),
                },
              ),
            ]);
        },
      }),
      { attachTo: document.body },
    );
    mounted.push(wrapper);

    trigger.value?.focus();
    trigger.value?.click();
    await nextTick();
    const dialog = document.body.querySelector<HTMLElement>("[role=alertdialog]");

    await vi.waitFor(() => expect(dialog).not.toBeNull());
    await vi.waitFor(() => expect(dialog?.contains(document.activeElement)).toBe(false));
    expect(document.activeElement).toBe(trigger.value);
  });
});
