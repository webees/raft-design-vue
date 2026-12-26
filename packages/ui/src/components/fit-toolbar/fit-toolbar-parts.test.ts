import { defineComponent, h, nextTick, reactive, ref, type VNodeChild } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import TooltipProvider from "../tooltip/TooltipProvider.vue";
import FitToolbarGroup from "./FitToolbarGroup.vue";
import FitToolbarSearch from "./FitToolbarSearch.vue";
import { provideFitToolbar, type FitToolbarContext } from "./fit-toolbar-context";
import { useFitItem } from "./use-fit-item";

const mounted: VueWrapper[] = [];

interface SearchTestProps {
  label?: string;
  "aria-label"?: string;
  value?: string;
  modelValue?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  minWidth?: number;
  collapseOrder?: number;
  clearLabel?: string;
  disabled?: boolean;
  placeholder?: string;
  "data-invalid"?: boolean;
  class?: string;
  style?: Record<string, string>;
  id?: string;
  "data-testid"?: string;
  "data-slot"?: string;
}

function toolbarContext(collapsed: boolean): FitToolbarContext {
  return {
    register() {},
    unregister() {},
    touch() {},
    taken: (_id, step) => collapsed && step === "collapse",
    more: () => [],
    moreShown: () => false,
    requestMeasure() {},
  };
}

function track<T extends VueWrapper>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

function mountSearch(initial: SearchTestProps, collapsed = false) {
  const props = reactive({ ...initial });
  const wrapper = track(
    mount(
      defineComponent({
        name: "FitToolbarSearchHost",
        setup() {
          provideFitToolbar(toolbarContext(collapsed));
          return () =>
            h(TooltipProvider, null, {
              default: () => h(FitToolbarSearch, props),
            });
        },
      }),
      { attachTo: document.body },
    ),
  );
  return [wrapper, props] as const;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  vi.restoreAllMocks();
});

describe("FitToolbarSearch", () => {
  it("keeps the label accessible-only and exposes a placeholder only when given", async () => {
    const [search] = mountSearch({
      label: "Search tasks",
      clearLabel: "Clear search",
    });
    await nextTick();
    const input = search.get<HTMLInputElement>("input[type=search]");
    expect(input.attributes("aria-label")).toBe("Search tasks");
    expect(input.element.getAttribute("placeholder")).toBeNull();

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      bottom: 40,
      height: 40,
      left: 0,
      right: 300,
      toJSON: () => ({}),
      top: 0,
      width: 300,
      x: 0,
      y: 0,
    });
    const [withHint] = mountSearch({
      label: "Search tasks",
      placeholder: "Find a task",
    });
    await vi.waitFor(() =>
      expect(withHint.get("input").attributes("placeholder")).toBe("Find a task"),
    );
  });

  it("routes field class/style and native input attrs like the upstream renderer", async () => {
    const [search] = mountSearch({
      "aria-label": "Search members",
      class: "field-class",
      style: { padding: "2px" },
      id: "search-input",
      "data-testid": "search",
      "data-slot": "custom-search",
    });
    await nextTick();
    const root = search.get('[data-slot="custom-search"]');
    const field = search.get("[data-fit-search-field]");
    const input = search.get('input[type="search"]');
    expect(root.classes()).not.toContain("field-class");
    expect(field.classes()).toContain("field-class");
    expect(field.attributes("style")).toContain("padding: 2px");
    expect(input.attributes("id")).toBe("search-input");
    expect(input.attributes("data-testid")).toBe("search");
    expect(input.attributes("aria-label")).toBe("Search members");
  });

  it("keeps focus on the field when clearing an uncontrolled value", async () => {
    const [search] = mountSearch({
      label: "Search tasks",
      clearLabel: "Clear search",
    });
    const component = search.findComponent(FitToolbarSearch);
    const input = search.get<HTMLInputElement>("input[type=search]");
    await input.setValue("bug");
    await nextTick();
    expect(component.emitted("update:modelValue")?.at(-1)).toEqual(["bug"]);

    await search.get('button[aria-label="Clear search"]').trigger("click");
    await nextTick();
    expect(input.element.value).toBe("");
    expect(component.emitted("update:modelValue")?.at(-1)).toEqual([""]);
    expect(document.activeElement).toBe(input.element);
  });

  it("opens the collapsed field, then clears and closes it with Escape", async () => {
    const [search] = mountSearch({ label: "Search tasks", clearLabel: "Clear search" }, true);
    const component = search.findComponent(FitToolbarSearch);
    const button = search.get<HTMLButtonElement>("button[aria-label='Search tasks']");
    await button.trigger("click");
    const input = search.get<HTMLInputElement>("input[type=search]");
    await vi.waitFor(() => expect(document.activeElement).toBe(input.element));

    await input.setValue("bug");
    await input.trigger("keydown", { key: "Escape" });
    await nextTick();
    expect(input.element.value).toBe("");
    expect(document.activeElement).toBe(input.element);
    expect(search.get("[data-fit-search-field]").attributes("data-open")).toBeDefined();

    await input.trigger("keydown", { key: "Escape" });
    await vi.waitFor(() => expect(document.activeElement).toBe(button.element));
    expect(search.get("[data-fit-search-field]").attributes("data-open")).toBeUndefined();
    expect(component.emitted("update:modelValue")?.at(-1)).toEqual([""]);
  });

  it("mirrors invalid and disabled state onto the field and controls", async () => {
    const [search] = mountSearch(
      {
        label: "Search tasks",
        disabled: true,
        "data-invalid": true,
      },
      true,
    );
    await nextTick();
    const field = search.get("[data-fit-search-field]");
    expect(field.attributes("data-invalid")).toBe("");
    expect(field.attributes("data-disabled")).toBe("");
    expect(search.get("button[aria-label='Search tasks']").attributes("disabled")).toBeDefined();

    const [shown] = mountSearch(
      {
        label: "Search tasks",
        disabled: true,
        "data-invalid": true,
        defaultValue: "bug",
      },
      true,
    );
    await nextTick();
    const input = shown.get<HTMLInputElement>("input[type=search]");
    expect(input.attributes("disabled")).toBeDefined();
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("data-invalid")).toBeDefined();
    expect(shown.element.querySelector("[data-invalid]")).toBe(
      shown.get("[data-fit-search-field]").element,
    );
  });

  it("cuts a hint by the field's content box, including borders", async () => {
    const [search, props] = mountSearch({
      label: "Search members",
      placeholder: "Search",
    });
    await nextTick();
    const input = search.get<HTMLInputElement>("input[type=search]");
    const root = search.element as HTMLElement;
    const probe = root.querySelector<HTMLElement>("span.absolute");
    expect(probe).not.toBeNull();
    input.element.style.paddingInlineStart = "12px";
    input.element.style.paddingInlineEnd = "12px";
    input.element.style.borderLeftWidth = "1px";
    input.element.style.borderRightWidth = "1px";
    vi.spyOn(input.element, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 94, 20));
    vi.spyOn(probe!, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, 0, (probe!.textContent?.length ?? 0) * 10, 20),
    );

    props.placeholder = "Search members";
    await vi.waitFor(() => expect(input.attributes("placeholder")).toBe("Searc…"));
  });
});

describe("FitToolbarGroup", () => {
  it("renders a VNode collapse summary instead of stringifying it", async () => {
    const content: VNodeChild = h("button", { "data-testid": "compact" }, "Compact");
    const wrapper = track(
      mount(
        defineComponent({
          name: "FitToolbarGroupHost",
          setup() {
            provideFitToolbar(toolbarContext(true));
            return () =>
              h("div", { "data-slot": "fit-toolbar" }, [
                h(FitToolbarGroup, {
                  collapsed: content,
                  collapseOrder: 1,
                  wrapOrder: 2,
                  wrapLine: "first",
                  firstLine: true,
                }),
              ]);
          },
        }),
      ),
    );
    await nextTick();
    expect(wrapper.get('[data-testid="compact"]').text()).toBe("Compact");
    const group = wrapper.get("[data-slot=fit-toolbar-group]");
    expect(group.attributes("role")).toBe("group");
    expect(group.attributes("data-fit-wrap-line")).toBe("first");
  });
});

describe("useFitItem", () => {
  it("updates registered steps and requests a fresh measure when reactive inputs change", async () => {
    let registration: Parameters<FitToolbarContext["register"]>[0] | undefined;
    let measures = 0;
    const collapse = ref<number | undefined>(1);
    const Item = defineComponent({
      name: "FitItem",
      setup() {
        const fit = useFitItem({ collapse: () => collapse.value });
        return () => h("button", { ...fit.props.value, ref: fit.ref }, "Action");
      },
    });
    const host = defineComponent({
      name: "FitItemHost",
      setup() {
        provideFitToolbar({
          ...toolbarContext(false),
          register: (item) => {
            registration = item;
          },
          requestMeasure: () => {
            measures += 1;
          },
        });
        return () => h(Item);
      },
    });

    const wrapper = track(mount(host));
    await nextTick();
    expect(registration?.steps.collapse).toBe(1);
    expect(wrapper.attributes("data-fit-steps")).toBe("collapse:1");
    const initialMeasures = measures;

    collapse.value = 3;
    await nextTick();
    expect(registration?.steps.collapse).toBe(3);
    expect(wrapper.attributes("data-fit-steps")).toBe("collapse:3");
    expect(measures).toBeGreaterThan(initialMeasures);
  });
});
