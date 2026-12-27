import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

import "../../styles.css";
import { tabKey } from "../../test/browser-engine";
import ListRowAccordion from "./ListRowAccordion.vue";
import ListRowAccordionTrigger from "./ListRowAccordionTrigger.vue";
import { ListRowAccordionItem, ListRowAccordionPanel } from "./list-row-accordion-parts";
import { ListRowBody, ListRowIcon, ListRowTitle, ListRowValue } from "./parts";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

function drawRule(element: Element): boolean {
  const rule = getComputedStyle(element, "::before");
  return (
    rule.display !== "none" &&
    rule.content !== "none" &&
    rule.content !== "normal" &&
    Number.parseFloat(rule.borderTopWidth) > 0
  );
}

interface ItemOptions {
  id: string;
  value: string;
  title: string;
  disabled?: boolean;
}

function item({ id, value, title, disabled = false }: ItemOptions) {
  return h(
    ListRowAccordionItem,
    { value, "data-testid": id },
    {
      default: () => [
        h(
          ListRowAccordionTrigger,
          { "data-testid": `${id}-trigger`, disabled },
          {
            default: () => [
              h(
                ListRowIcon,
                {},
                {
                  default: () =>
                    h("span", {
                      style: "display:block;width:20px;height:20px",
                      "aria-hidden": "true",
                    }),
                },
              ),
              h(
                ListRowBody,
                {},
                {
                  default: () => [
                    h(ListRowTitle, { "data-testid": `${id}-title` }, { default: () => title }),
                  ],
                },
              ),
              h(ListRowValue, {}, { default: () => "4" }),
            ],
          },
        ),
        h(
          ListRowAccordionPanel,
          { "data-testid": `${id}-panel` },
          {
            default: () => h("span", { "data-testid": `${id}-content` }, "Online"),
          },
        ),
      ],
    },
  );
}

function mountAccordion(options: { multiple?: boolean; defaultValue?: string | string[] } = {}) {
  const onValueChange = vi.fn();
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          "div",
          { style: "width:390px" },
          h(
            ListRowAccordion,
            {
              multiple: options.multiple ?? false,
              defaultValue: options.defaultValue,
              "onUpdate:modelValue": onValueChange,
            },
            {
              default: () => [
                item({ id: "first", value: "a", title: "Computer" }),
                item({ id: "disabled", value: "b", title: "Disabled", disabled: true }),
                item({ id: "second", value: "c", title: "Runtime" }),
              ],
            },
          ),
        );
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  const root = wrapper.element as HTMLElement;
  const get = (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
  return { wrapper, onValueChange, get };
}

describe("ListRowAccordion in a browser", () => {
  it("draws the settings hairline between items but not before the first", async () => {
    const { get } = mountAccordion();
    await vi.waitFor(() => expect(get("first").getBoundingClientRect().height).toBeGreaterThan(0));
    expect(drawRule(get("first"))).toBe(false);
    expect(drawRule(get("second"))).toBe(true);
    expect(getComputedStyle(get("second"), "::before").left).toBe("16px");
    expect(drawRule(get("first-trigger"))).toBe(false);
  });

  it("opens on Enter, closes on Space, keeps focus, and labels its region", async () => {
    const { get } = mountAccordion();
    const trigger = get("first-trigger");
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    expect(document.activeElement).toBe(trigger);
    const panel = get("first-panel");
    expect(panel.getAttribute("role")).toBe("region");
    expect(panel.getAttribute("aria-labelledby")).toBe(trigger.id);
    expect(get("first-content").textContent).toBe("Online");

    await userEvent.keyboard(" ");
    await vi.waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("false"));
    expect(document.activeElement).toBe(trigger);
  });

  it("skips disabled triggers and keeps one item open unless multiple is set", async () => {
    const single = mountAccordion();
    single.get("first-trigger").focus();
    await userEvent.keyboard(tabKey);
    expect(document.activeElement).toBe(single.get("second-trigger"));
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() =>
      expect(single.get("second-trigger").getAttribute("aria-expanded")).toBe("true"),
    );
    single.get("first-trigger").click();
    await vi.waitFor(() =>
      expect(single.get("second-trigger").getAttribute("aria-expanded")).toBe("false"),
    );
    expect(single.get("first-trigger").getAttribute("aria-expanded")).toBe("true");
    single.wrapper.unmount();

    const multiple = mountAccordion({ multiple: true });
    multiple.get("first-trigger").click();
    multiple.get("second-trigger").click();
    await vi.waitFor(() => {
      expect(multiple.get("first-trigger").getAttribute("aria-expanded")).toBe("true");
      expect(multiple.get("second-trigger").getAttribute("aria-expanded")).toBe("true");
    });
  });

  it("aligns panel content with the trigger text and turns its chevron while open", async () => {
    const { get } = mountAccordion({ defaultValue: "a" });
    const trigger = get("first-trigger");
    await vi.waitFor(() => expect(getComputedStyle(trigger).paddingTop).toBe("12px"));
    const title = get("first-title").getBoundingClientRect();
    const content = get("first-content").getBoundingClientRect();
    const panel = get("first-panel").getBoundingClientRect();
    expect(content.left).toBeCloseTo(title.left, 0);
    expect(content.left - panel.left).toBeCloseTo(48, 0);
    expect(panel.top).toBeCloseTo(trigger.getBoundingClientRect().bottom, 0);
    expect(getComputedStyle(get("first-panel")).paddingBottom).toBe("12px");
    expect(getComputedStyle(get("first-panel")).paddingRight).toBe("16px");

    const chevron = trigger.querySelector<HTMLElement>("[data-slot=list-row-chevron]")!;
    await vi.waitFor(() => expect(getComputedStyle(chevron).rotate).toBe("180deg"));
  });
});
