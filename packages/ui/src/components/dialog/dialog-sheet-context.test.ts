import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, provide, ref } from "vue";
import { describe, expect, it } from "vitest";

import {
  DialogSheetProvider,
  dialogSheetContextKey,
  provideDialogSheetReset,
  useDialogSheet,
  useInDialogSheet,
  useInDialogSheetHead,
} from "./dialog-sheet-context";
import { usePopupSheet } from "../../lib/popup-boundary";

describe("dialog sheet context", () => {
  it("returns inert defaults outside any provider", () => {
    let sheet: ReturnType<typeof useDialogSheet>;
    let state: ReturnType<typeof useInDialogSheet>;
    let head: ReturnType<typeof useInDialogSheetHead>;
    mount(
      defineComponent({
        setup() {
          sheet = useDialogSheet();
          state = useInDialogSheet();
          head = useInDialogSheetHead();
          return () => h("div");
        },
      }),
    );
    expect(sheet!).toBeNull();
    expect(state!.sheet).toBeNull();
    expect(state!.inSheet.value).toBe(false);
    expect(head!).toBeNull();
  });

  it("resets nested dialog scopes to plain dialogs with empty slots", async () => {
    let childSheet: ReturnType<typeof useDialogSheet>;
    let childState: ReturnType<typeof useInDialogSheet>;
    let childHead: ReturnType<typeof useInDialogSheetHead>;
    const mounted = mount(
      defineComponent({
        setup() {
          const sheet = ref(true);
          provide(dialogSheetContextKey, {
            sheet,
            commitSlot: ref(null),
            bodyEndSlot: ref(null),
          });
          provideDialogSheetReset();
          return () =>
            h(
              defineComponent({
                setup() {
                  childSheet = useDialogSheet();
                  childState = useInDialogSheet();
                  childHead = useInDialogSheetHead();
                  return () => h("div");
                },
              }),
            );
        },
      }),
    );

    expect(childSheet!.sheet.value).toBe(false);
    expect(childSheet!.commitSlot.value).toBeNull();
    expect(childSheet!.bodyEndSlot.value).toBeNull();
    expect(childState!.inSheet.value).toBe(false);
    expect(childHead!.value).toBe(false);
    await nextTick();
    mounted.unmount();
  });

  it("scopes popup boundaries to the sheet head and surface only on phones", () => {
    let phone: ReturnType<typeof usePopupSheet>;
    let desktop: ReturnType<typeof usePopupSheet>;
    const popup = document.createElement("div");
    const head = document.createElement("div");
    head.dataset.slot = "dialog-header";
    popup.append(head);
    const Probe = defineComponent({
      setup() {
        phone = usePopupSheet();
        return () => h("div");
      },
    });
    const desktopMount = mount(DialogSheetProvider, {
      props: { sheet: false, popup },
      slots: {
        default: () =>
          h(
            defineComponent({
              setup() {
                desktop = usePopupSheet();
                return () => h("div");
              },
            }),
          ),
      },
    });
    expect(desktop!.head()).toBeNull();
    expect(desktop!.surface()).toBeNull();
    desktopMount.unmount();

    const sheetMount = mount(DialogSheetProvider, {
      props: { sheet: true, popup },
      slots: { default: () => h(Probe) },
    });
    expect(phone!.head()).toBe(head);
    expect(phone!.surface()).toBe(popup);
    sheetMount.unmount();

    const emptyMount = mount(DialogSheetProvider, {
      props: { sheet: true },
      slots: { default: () => h(Probe) },
    });
    expect(phone!.head()).toBeNull();
    expect(phone!.surface()).toBeNull();
    emptyMount.unmount();
  });
});
