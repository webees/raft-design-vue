import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import "../../styles.css";
import ComposerInput from "./ComposerInput.vue";
import ComposerSuggestionList from "./ComposerSuggestionList.vue";
import SortableComposerAttachments from "./SortableComposerAttachments.vue";
import {
  ComposerSuggestionContent,
  ComposerSuggestionMeta,
  ComposerSuggestionOption,
} from "./composer-suggestion-parts";
import { useComposerSuggestions } from "./use-composer-suggestions";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

function mountSortable(reorder = vi.fn()) {
  const items = ref(["a", "b", "c"]);
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          SortableComposerAttachments,
          {
            items: items.value,
            onReorder: (next: string[]) => {
              reorder(next);
              items.value = next;
            },
          },
          {
            default: (slotProps: { id: string; dragging: boolean; home: boolean }) =>
              h(
                "button",
                {
                  type: "button",
                  "data-row-slot": slotProps.id,
                  "data-slot-dragging": String(slotProps.dragging),
                  "data-slot-home": String(slotProps.home),
                },
                slotProps.id,
              ),
          },
        );
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  return { items, reorder, wrapper };
}

const attachment = (id: string) =>
  [...document.querySelectorAll<HTMLElement>('[data-slot="sortable-composer-attachment"]')].find(
    (element) => element.textContent?.trim() === id,
  );

describe("Composer sorting and announcements in Chromium", () => {
  it("tracks the dragged attachment's real home and clears drag state after dropping", async () => {
    const { reorder } = mountSortable();
    expect(attachment("a")?.hasAttribute("data-long-press-owner")).toBe(true);

    document.querySelector<HTMLButtonElement>('[data-row-slot="a"]')!.focus();
    await userEvent.keyboard("{Space}");
    await nextTick();
    expect(attachment("a")?.getAttribute("data-dragging")).toBe("true");
    expect(attachment("a")?.hasAttribute("data-drag-origin")).toBe(true);
    expect(document.querySelector('[data-row-slot="a"]')?.getAttribute("data-slot-home")).toBe(
      "true",
    );

    await userEvent.keyboard("{ArrowRight}");
    await nextTick();
    expect(document.querySelector('[data-row-slot="a"]')?.getAttribute("data-slot-home")).toBe(
      "false",
    );
    expect(attachment("a")?.hasAttribute("data-drag-origin")).toBe(false);

    await userEvent.keyboard("{ArrowLeft}");
    await nextTick();
    expect(document.querySelector('[data-row-slot="a"]')?.getAttribute("data-slot-home")).toBe(
      "true",
    );
    expect(attachment("a")?.hasAttribute("data-drag-origin")).toBe(true);

    await userEvent.keyboard("{Space}");
    await nextTick();
    expect(reorder).toHaveBeenCalledWith(["a", "b", "c"]);
    expect(
      document.querySelectorAll('[data-slot="sortable-composer-attachment"][data-dragging="true"]'),
    ).toHaveLength(0);
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(document.querySelector('[data-row-slot="a"]')),
    );
  });

  it("announces cancellation instead of leaving the last drag-over message", async () => {
    mountSortable();
    document.querySelector<HTMLButtonElement>('[data-row-slot="a"]')!.focus();
    await userEvent.keyboard("{Space}{ArrowRight}");
    await nextTick();
    expect(document.querySelector('[data-slot="drag-live-region"]')?.textContent).toContain(
      "Over position 2 of 3",
    );

    await userEvent.keyboard("{Escape}");
    await nextTick();
    expect(document.querySelector('[data-slot="drag-live-region"]')?.textContent).toContain(
      "Cancelled. a is back in position 1 of 3.",
    );
    expect(document.querySelector('[data-slot="drag-live-region"]')?.textContent).not.toContain(
      "Over position 2",
    );
  });
});

describe("Composer suggestion parts in Chromium", () => {
  it("keeps list attributes and listbox semantics on the scroll area only", async () => {
    const wrapper = mount(ComposerSuggestionList, {
      attachTo: document.body,
      attrs: {
        id: "suggestions-probe",
        role: "listbox",
        "data-testid": "suggestions-probe",
      },
      slots: {
        default: () =>
          h(
            ComposerSuggestionOption,
            { id: "suggestions-probe-option", role: "option" },
            {
              default: () => "Alpha",
            },
          ),
      },
    });
    mounted.push(wrapper);
    await vi.waitFor(() =>
      expect(document.querySelector('[data-testid="suggestions-probe"]')).not.toBeNull(),
    );

    expect(document.querySelectorAll("#suggestions-probe")).toHaveLength(1);
    expect(document.querySelectorAll('[data-testid="suggestions-probe"]')).toHaveLength(1);
    expect(document.querySelectorAll('[role="listbox"]')).toHaveLength(1);
    const list = document.querySelector("#suggestions-probe");
    expect(list?.getAttribute("data-slot")).toBe("composer-suggestion-list");
    expect(
      document.querySelector('[data-slot="composer-suggestion-popup"]')?.getAttribute("role"),
    ).toBe("presentation");
  });

  it("matches upstream element and meta semantics", () => {
    const content = mount(ComposerSuggestionContent, {
      slots: { default: () => "Alpha" },
    });
    const option = mount(ComposerSuggestionOption, {
      slots: { default: () => "Alpha" },
    });
    const overridden = mount(ComposerSuggestionOption, {
      attrs: { role: "presentation" },
      slots: { default: () => "Beta" },
    });
    const code = mount(ComposerSuggestionMeta, {
      props: { variant: "code" },
      slots: { default: () => "Enter" },
    });
    const plain = mount(ComposerSuggestionMeta, {
      slots: { default: () => "Enter" },
    });
    for (const wrapper of [content, option, overridden, code, plain]) mounted.push(wrapper);

    expect(content.element.tagName).toBe("DIV");
    expect(option.attributes("role")).toBe("option");
    expect(overridden.attributes("role")).toBe("presentation");
    expect(code.element.className).toContain("font-mono");
    expect(code.element.className).toContain("text-mono-meta");
    expect(plain.element.className).not.toContain("font-mono");
  });

  it("merges wrapperClassName into the input frame rather than the textarea", () => {
    const wrapper = mount(ComposerInput, {
      attachTo: document.body,
      props: { class: "textarea-probe", wrapperClassName: "frame-probe" },
      attrs: { "data-testid": "composer-input-probe" },
    });
    mounted.push(wrapper);

    const frame = document.querySelector<HTMLElement>('[data-slot="scroll-area-textarea"]');
    const textarea = document.querySelector<HTMLTextAreaElement>(
      '[data-testid="composer-input-probe"]',
    );
    expect(frame?.classList.contains("frame-probe")).toBe(true);
    expect(frame?.className).toContain("[--r-scroll-area-resize-grip-size:0px]");
    expect(textarea?.classList.contains("frame-probe")).toBe(false);
    expect(textarea?.classList.contains("textarea-probe")).toBe(true);
  });

  it("connects useComposerSuggestions to ComposerInput and ComposerSuggestionList", async () => {
    const value = ref("");
    const Host = defineComponent({
      setup() {
        const suggestions = useComposerSuggestions({
          value,
          onValueChange: (next) => {
            value.value = next;
          },
          detectTrigger: (text) => {
            const match = /(?:^|\s)([@#][^\s]*)$/.exec(text);
            const token = match?.[1];
            return token
              ? {
                  marker: token[0]!,
                  query: token.slice(1),
                  start: text.length - token.length,
                }
              : null;
          },
          getItems: () => [{ label: "alpha" }, { label: "beta" }],
          getItemText: (item) => `${item.label} `,
        });
        return () =>
          h("div", { style: { position: "relative", padding: "120px" } }, [
            h(ComposerInput, {
              ...suggestions.getInputProps(),
              "data-testid": "suggestions-input",
            }),
            suggestions.open.value
              ? h(
                  ComposerSuggestionList,
                  {
                    ...suggestions.getListProps(),
                    container: null,
                  },
                  {
                    default: () =>
                      suggestions.items.value.map((item, index) =>
                        h(ComposerSuggestionOption, suggestions.getOptionProps(item, index), {
                          default: () => item.label,
                        }),
                      ),
                  },
                )
              : null,
            h("button", { type: "button", "data-testid": "outside-target" }, "Outside"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);

    const input = document.querySelector<HTMLTextAreaElement>('[data-testid="suggestions-input"]')!;
    await userEvent.type(input, "@a");
    await vi.waitFor(() =>
      expect(document.querySelector('[data-slot="composer-suggestion-list"]')).not.toBeNull(),
    );

    const listId = input.getAttribute("aria-controls");
    expect(listId).toBeTruthy();
    expect(document.querySelectorAll(`#${listId}`)).toHaveLength(1);
    expect(document.getElementById(listId!)?.getAttribute("data-slot")).toBe(
      "composer-suggestion-list",
    );

    await userEvent.keyboard("{ArrowDown}{Enter}");
    await vi.waitFor(() => expect(input.value).toBe("beta "));
    expect(input.selectionStart).toBe(5);

    await userEvent.type(input, "@a");
    await vi.waitFor(() =>
      expect(document.querySelector('[data-slot="composer-suggestion-list"]')).not.toBeNull(),
    );
    document.querySelector<HTMLButtonElement>('[data-testid="outside-target"]')!.focus();
    await nextTick();
    expect(document.querySelector('[data-slot="composer-suggestion-list"]')).toBeNull();
  });
});
