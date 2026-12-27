import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref, type PropType, type VNode } from "vue";

import "../../styles.css";
import FitToolbar from "./FitToolbar.vue";
import FitToolbarGroup from "./FitToolbarGroup.vue";
import type { FitSteps } from "./fit-toolbar-context";
import { useFitItem } from "./use-fit-item";

const mounted: VueWrapper[] = [];

const frame = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );

const Item = defineComponent({
  name: "FitToolbarBrowserItem",
  props: {
    id: { type: String, default: "" },
    narrow: Boolean,
    steps: { type: Object as PropType<FitSteps>, default: () => ({}) },
  },
  setup(props) {
    const item = useFitItem(props.steps);
    return () =>
      h(
        "button",
        {
          "data-testid": props.id,
          type: "button",
          ...item.props.value,
          style: {
            flex: "none",
            width: `${props.narrow || item.taken("label") ? 40 : 90}px`,
            height: "32px",
          },
        },
        props.id,
      );
  },
});

const Bar = defineComponent({
  name: "FitToolbarBrowserBar",
  props: {
    wrap: { type: Boolean, default: true },
    firstLine: { type: String as PropType<"c">, default: void 0 },
    collapse: Boolean,
  },
  setup(props) {
    return () =>
      h(
        FitToolbar,
        { wrap: props.wrap, class: "gap-2", "data-testid": "bar", style: "width: 100%" },
        {
          default: () => [
            h(
              FitToolbarGroup,
              { class: "gap-2", "data-testid": "a" },
              { default: () => [h(Item, { id: "a1" }), h(Item, { id: "a2" })] },
            ),
            h(
              FitToolbarGroup,
              {
                class: "gap-2",
                "data-testid": "b",
                collapseOrder: props.collapse ? 0 : void 0,
                collapsed: props.collapse ? h(Item, { id: "b-one", narrow: true }) : void 0,
              },
              { default: () => [h(Item, { id: "b1" }), h(Item, { id: "b2" })] },
            ),
            h(
              FitToolbarGroup,
              {
                class: "gap-2",
                "data-testid": "c",
                firstLine: props.firstLine === "c",
              },
              { default: () => h(Item, { id: "c1" }) },
            ),
          ],
        },
      );
  },
});

function mountInRegion(width: number, content: VNode) {
  const region = document.createElement("div");
  region.dataset.testid = "region";
  region.style.width = `${width}px`;
  document.body.append(region);
  const wrapper = mount(content, { attachTo: region });
  mounted.push(wrapper);
  return { region, wrapper };
}

const element = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
const box = (id: string) => element(id).getBoundingClientRect();

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("FitToolbar layout and keyboard behavior", () => {
  it("keeps groups on one line when they fit and wraps the last group into the region", async () => {
    mountInRegion(420, h(Bar));
    await vi.waitFor(() => expect(element("bar").hasAttribute("data-fit-wrapping")).toBe(true));

    expect(box("b").top).toBe(box("a").top);
    expect(box("c").top - box("a").bottom).toBe(8);
    expect(box("c1").left).toBe(box("region").left);
    expect(box("b").left - box("a").right).toBe(8);
    for (const id of ["a1", "a2", "b1", "b2", "c1"]) {
      expect(box(id).right, id).toBeLessThanOrEqual(box("region").right);
    }
  });

  it("keeps the first-line group in place and wraps the group before it", async () => {
    mountInRegion(420, h(Bar, { firstLine: "c" }));
    await vi.waitFor(() => expect(element("b").hasAttribute("data-fit-wrap")).toBe(true));

    expect(element("c").hasAttribute("data-fit-wrap")).toBe(false);
    expect(box("c").top).toBe(box("a").top);
    expect(box("b").top).toBeGreaterThan(box("a").bottom);
  });

  it("collapses a group to its compact content when wrapping is disabled", async () => {
    mountInRegion(420, h(Bar, { wrap: false, collapse: true }));
    await vi.waitFor(() => expect(element("b").hasAttribute("data-fit-collapse")).toBe(true));

    expect(element("bar").hasAttribute("data-fit-wrapping")).toBe(false);
    expect(element("b1").getClientRects().length).toBe(0);
    expect(element("b-one").getClientRects().length).toBeGreaterThan(0);
    expect(box("c").top).toBe(box("a").top);
    expect(box("c1").right).toBeLessThanOrEqual(box("region").right);
  });

  it("reflows when its region narrows and widens", async () => {
    const { region } = mountInRegion(1000, h(Bar));
    await frame();
    expect(element("bar").hasAttribute("data-fit-wrapping")).toBe(false);

    region.style.width = "420px";
    await vi.waitFor(() => expect(element("bar").hasAttribute("data-fit-wrapping")).toBe(true));

    region.style.width = "1000px";
    await vi.waitFor(() => expect(element("bar").hasAttribute("data-fit-wrapping")).toBe(false));
  });

  it("moves focus in visual order, skips disabled controls, and loops", async () => {
    const host = document.createElement("div");
    host.style.width = "320px";
    document.body.append(host);
    const wrapper = mount(FitToolbar, {
      props: { loopFocus: true, style: "width: 100%" },
      attrs: { "aria-label": "Actions" },
      slots: {
        default: () => [
          h("button", { type: "button", "data-testid": "one" }, "One"),
          h("button", { type: "button", disabled: true, "data-testid": "disabled" }, "Disabled"),
          h("button", { type: "button", "data-testid": "three" }, "Three"),
          h("span", { "aria-hidden": "true" }, [
            h("button", { type: "button", "data-testid": "hidden" }, "Hidden"),
          ]),
        ],
      },
      attachTo: host,
    });
    mounted.push(wrapper);
    await frame();

    const one = element("one");
    const three = element("three");
    one.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(three);
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(one);
    await userEvent.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(three);

    three.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", ctrlKey: true, bubbles: true }),
    );
    expect(document.activeElement).toBe(three);
    three.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(document.activeElement).toBe(three);
  });

  it("gives the toolbar one tab stop and returns to the last-focused control", async () => {
    const buttons = ref<HTMLButtonElement[]>([]);
    const host = document.createElement("div");
    host.style.width = "320px";
    document.body.append(host);
    const wrapper = mount(FitToolbar, {
      props: { style: "width: 100%" },
      slots: {
        default: () =>
          ["First", "Second", "Third"].map((label, index) =>
            h(
              "button",
              {
                type: "button",
                "data-testid": `item-${index}`,
                ref: (value: unknown) => {
                  buttons.value[index] = value as HTMLButtonElement;
                },
              },
              label,
            ),
          ),
      },
      attachTo: host,
    });
    mounted.push(wrapper);
    await frame();

    const controls = ["item-0", "item-1", "item-2"].map(element);
    expect(controls.map((control) => control.tabIndex)).toEqual([0, -1, -1]);

    controls[2]!.focus();
    expect(controls.map((control) => control.tabIndex)).toEqual([-1, -1, 0]);
    await userEvent.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(controls[1]);
    expect(controls.map((control) => control.tabIndex)).toEqual([-1, 0, -1]);
  });
});
