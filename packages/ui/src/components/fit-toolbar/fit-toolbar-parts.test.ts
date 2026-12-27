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
  onKeyDown?: (event: KeyboardEvent) => void;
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

  it("tracks search fields on the toolbar root and restores its counter", async () => {
    const first = ref(true);
    const second = ref(true);
    const wrapper = track(
      mount(
        defineComponent({
          name: "FitToolbarSearchRootHost",
          setup() {
            provideFitToolbar(toolbarContext(false));
            return () =>
              h(TooltipProvider, null, {
                default: () =>
                  h("div", { "data-slot": "fit-toolbar" }, [
                    first.value ? h(FitToolbarSearch, { key: "first", label: "First" }) : null,
                    second.value ? h(FitToolbarSearch, { key: "second", label: "Second" }) : null,
                  ]),
              });
          },
        }),
        { attachTo: document.body },
      ),
    );
    await nextTick();
    const root = wrapper.get('[data-slot="fit-toolbar"]').element;
    expect(root.getAttribute("data-fit-search")).toBe("");
    expect(root.getAttribute("data-fit-search-count")).toBe("2");

    first.value = false;
    await nextTick();
    expect(root.getAttribute("data-fit-search-count")).toBe("1");

    second.value = false;
    await nextTick();
    expect(root.hasAttribute("data-fit-search")).toBe(false);
    expect(root.hasAttribute("data-fit-search-count")).toBe(false);
  });

  it("uses an explicit least width and otherwise measures up to the search cap", async () => {
    const [explicit] = mountSearch({ minWidth: 73 });
    await nextTick();
    expect(explicit.get('[data-slot="fit-toolbar-search"]').attributes("style")).toContain(
      "--fit-search-min: 73px",
    );

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 300, 20),
    );
    const [measured] = mountSearch({ label: "Search tasks" });
    await vi.waitFor(() =>
      expect(measured.get('[data-slot="fit-toolbar-search"]').attributes("style")).toContain(
        "--fit-search-min: 120px",
      ),
    );
  });

  it("hides earlier toolbar controls while open and restores them on Escape", async () => {
    let searchRoot: HTMLElement | undefined;
    const wrapper = track(
      mount(
        defineComponent({
          name: "FitToolbarSearchCoverHost",
          setup() {
            provideFitToolbar(toolbarContext(true));
            return () =>
              h(TooltipProvider, null, {
                default: () =>
                  h("div", { "data-slot": "fit-toolbar" }, [
                    h("button", { "data-testid": "before", type: "button" }, "Filter"),
                    h("button", { "data-fit-break": "", type: "button" }, "Break"),
                    h("button", { "data-testid": "ordered", type: "button", style: "order: 2" }),
                    h("button", { "data-testid": "inert", inert: "", type: "button" }),
                    h(FitToolbarSearch, {
                      label: "Search tasks",
                      ref: (value: unknown) => {
                        searchRoot = (value as { $el?: HTMLElement } | null)?.$el;
                      },
                    }),
                  ]),
              });
          },
        }),
        { attachTo: document.body },
      ),
    );
    await nextTick();
    const root = wrapper.get('[data-slot="fit-toolbar"]').element as HTMLElement;
    const before = wrapper.get('[data-testid="before"]').element as HTMLElement;
    const ordered = wrapper.get('[data-testid="ordered"]').element as HTMLElement;
    const inert = wrapper.get('[data-testid="inert"]').element as HTMLElement;
    const search = searchRoot!;
    const spacer = search.querySelector<HTMLElement>(
      "[data-fit-search-spacer], [data-slot=fit-toolbar-search-spacer]",
    )!;
    const field = search.querySelector<HTMLElement>("[data-fit-search-field]")!;
    root.style.borderLeftWidth = "2px";
    root.style.paddingInlineStart = "6px";
    root.style.direction = "rtl";
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 240, 40));
    vi.spyOn(spacer, "getBoundingClientRect").mockReturnValue(new DOMRect(20, 0, 80, 40));
    vi.spyOn(field, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 120, 40));

    await wrapper.get('[data-slot="fit-toolbar-search-button"]').trigger("click");
    await vi.waitFor(() =>
      expect(
        search.querySelector("[data-fit-search-field]")?.getAttribute("data-open"),
      ).toBeDefined(),
    );
    expect(before.hasAttribute("data-fit-search-covered")).toBe(true);
    expect(before.hasAttribute("inert")).toBe(true);
    expect(before.style.visibility).toBe("hidden");
    expect(ordered.hasAttribute("data-fit-search-covered")).toBe(false);
    expect(inert.getAttribute("data-fit-search-covered")).toBeNull();
    expect(field.style.insetInlineStart).toBe("6px");
    expect(field.style.insetInlineEnd).toBe("18px");

    await wrapper.get("input[type=search]").trigger("keydown", { key: "Escape" });
    await vi.waitFor(() => expect(before.hasAttribute("data-fit-search-covered")).toBe(false));
    expect(before.hasAttribute("inert")).toBe(false);
    expect(before.style.visibility).toBe("");
  });

  it("keeps IME and already-handled Escape keys away from the field behavior", async () => {
    const onKeyDown = vi.fn();
    const [search] = mountSearch(
      {
        label: "Search tasks",
        defaultValue: "bug",
        onKeyDown,
      },
      true,
    );
    await nextTick();
    const input = search.get<HTMLInputElement>("input[type=search]");
    await input.trigger("keydown", { key: "Escape", isComposing: true });
    expect(input.element.value).toBe("bug");
    expect(onKeyDown).toHaveBeenCalledOnce();

    onKeyDown.mockImplementation((event) => event.preventDefault());
    await input.trigger("keydown", { key: "Escape" });
    expect(input.element.value).toBe("bug");
  });

  it("closes the open field when focus moves outside it", async () => {
    const [search] = mountSearch({ label: "Search tasks" }, true);
    await nextTick();
    const button = search.get<HTMLButtonElement>("[data-slot=fit-toolbar-search-button]");
    await button.trigger("click");
    const input = search.get<HTMLInputElement>("input[type=search]");
    await vi.waitFor(() => expect(document.activeElement).toBe(input.element));

    const outside = document.createElement("button");
    document.body.append(outside);
    input.element.dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }),
    );
    await nextTick();
    expect(search.get("[data-fit-search-field]").attributes("data-open")).toBeUndefined();
    outside.remove();
  });

  it("lets an empty Escape continue when the field is not collapsed", async () => {
    const events: KeyboardEvent[] = [];
    const [search] = mountSearch({
      label: "Search tasks",
      onKeyDown: (event) => {
        events.push(event);
      },
    });
    const input = search.get<HTMLInputElement>("input[type=search]");
    await input.trigger("keydown", { key: "Escape" });
    expect(events).toHaveLength(1);
    expect(events[0]?.defaultPrevented).toBe(false);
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

  it("reveals the active item and keeps scroll overflow edges and wheel handling in sync", async () => {
    const wrapper = track(
      mount(
        defineComponent({
          name: "FitToolbarScrollGroupHost",
          setup() {
            provideFitToolbar(toolbarContext(false));
            return () =>
              h(
                FitToolbarGroup,
                { overflow: "scroll" },
                {
                  default: () => [
                    h("button", { id: "one", "data-active": "", type: "button" }, "One"),
                    h("button", { id: "two", type: "button" }, "Two"),
                  ],
                  end: () => h("button", { id: "end", type: "button" }, "End"),
                },
              );
          },
        }),
        { attachTo: document.body },
      ),
    );
    const scroller = wrapper.get('[data-slot="scroll-area"]').element as HTMLElement;
    const one = wrapper.get("#one").element as HTMLElement;
    Object.defineProperties(scroller, {
      clientWidth: { configurable: true, value: 200 },
      getBoundingClientRect: {
        configurable: true,
        value: () => new DOMRect(0, 0, 200, 20),
      },
      scrollLeft: { configurable: true, value: 0, writable: true },
      scrollWidth: { configurable: true, value: 500 },
    });
    Object.defineProperties(one, {
      getBoundingClientRect: {
        configurable: true,
        value: () => new DOMRect(300, 0, 50, 20),
      },
      offsetWidth: { configurable: true, value: 50 },
    });
    await nextTick();
    await nextTick();

    expect(scroller.scrollLeft).toBe(174);
    expect(scroller.getAttribute("data-overflow")).toBe("both");

    const wheel = new WheelEvent("wheel", {
      deltaX: 10,
      deltaY: 60,
      bubbles: true,
      cancelable: true,
    });
    scroller.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(scroller.scrollLeft).toBe(234);
    const horizontal = new WheelEvent("wheel", {
      deltaX: 60,
      deltaY: 10,
      bubbles: true,
      cancelable: true,
    });
    scroller.dispatchEvent(horizontal);
    expect(horizontal.defaultPrevented).toBe(false);

    scroller.scrollLeft = 0;
    scroller.dispatchEvent(new Event("scroll"));
    expect(scroller.getAttribute("data-overflow")).toBe("end");
  });

  it("tracks resize and mutation observers, manual scrolling and hidden scroll regions", async () => {
    let resizeCallback: (() => void) | undefined;
    let mutationCallback: ((records: MutationRecord[]) => void) | undefined;
    const originalResize = window.ResizeObserver;
    const originalMutation = window.MutationObserver;
    class ResizeStub {
      constructor(callback: () => void) {
        resizeCallback = callback;
      }
      observe() {}
      disconnect() {}
    }
    class MutationStub {
      constructor(callback: (records: MutationRecord[]) => void) {
        mutationCallback = callback;
      }
      observe() {}
      disconnect() {}
    }
    Object.defineProperty(window, "ResizeObserver", {
      configurable: true,
      value: ResizeStub,
    });
    Object.defineProperty(window, "MutationObserver", {
      configurable: true,
      value: MutationStub,
    });
    const wrapper = track(
      mount(
        defineComponent({
          name: "FitToolbarObservedGroupHost",
          setup() {
            provideFitToolbar(toolbarContext(false));
            return () =>
              h(
                FitToolbarGroup,
                { overflow: "scroll" },
                {
                  default: () => [
                    h("button", { id: "one", "data-active": "", type: "button" }, "One"),
                    h("button", { id: "two", type: "button" }, "Two"),
                  ],
                },
              );
          },
        }),
        { attachTo: document.body },
      ),
    );
    const scroller = wrapper.get('[data-slot="scroll-area"]').element as HTMLElement;
    const one = wrapper.get("#one").element as HTMLElement;
    const two = wrapper.get("#two").element as HTMLElement;
    Object.defineProperties(scroller, {
      clientWidth: { configurable: true, value: 200 },
      getBoundingClientRect: {
        configurable: true,
        value: () => new DOMRect(0, 0, 200, 20),
      },
      scrollLeft: { configurable: true, value: 0, writable: true },
      scrollWidth: { configurable: true, value: 500 },
    });
    Object.defineProperties(one, {
      getBoundingClientRect: {
        configurable: true,
        value: () => new DOMRect(300, 0, 50, 20),
      },
      offsetWidth: { configurable: true, value: 50 },
    });
    Object.defineProperties(two, {
      getBoundingClientRect: {
        configurable: true,
        value: () => new DOMRect(150, 0, 50, 20),
      },
      offsetWidth: { configurable: true, value: 50 },
    });
    await nextTick();
    await nextTick();
    expect(scroller.getAttribute("data-overflow")).toBe("both");
    expect(scroller.scrollLeft).toBe(174);
    Object.defineProperty(one, "getBoundingClientRect", {
      configurable: true,
      value: () => new DOMRect(10, 0, 50, 20),
    });
    resizeCallback?.();
    expect(scroller.scrollLeft).toBe(160);

    scroller.scrollLeft = 100;
    scroller.dispatchEvent(new Event("scroll"));
    resizeCallback?.();
    expect(scroller.scrollLeft).toBe(100);

    mutationCallback?.([
      { type: "attributes", target: two, addedNodes: [] } as unknown as MutationRecord,
      {
        type: "childList",
        addedNodes: [document.createTextNode("x")],
      } as unknown as MutationRecord,
    ]);
    expect(scroller.scrollLeft).toBe(100);
    const wrapperDiv = document.createElement("div");
    wrapperDiv.innerHTML = "<button data-active></button>";
    mutationCallback?.([
      { type: "childList", addedNodes: [wrapperDiv] } as unknown as MutationRecord,
    ]);
    expect(scroller.getAttribute("data-overflow")).toBe("both");

    two.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    document.body.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    one.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    Object.defineProperties(scroller, {
      clientWidth: { configurable: true, value: 500 },
      scrollWidth: { configurable: true, value: 500 },
    });
    const hidden = new WheelEvent("wheel", { deltaX: 0, deltaY: 20, cancelable: true });
    scroller.dispatchEvent(hidden);
    expect(hidden.defaultPrevented).toBe(false);
    Object.defineProperties(scroller, {
      clientWidth: { configurable: true, value: 200 },
      scrollWidth: { configurable: true, value: 500 },
    });
    scroller.scrollLeft = 250;
    const shallow = new WheelEvent("wheel", { deltaX: 20, deltaY: 10, cancelable: true });
    scroller.dispatchEvent(shallow);
    expect(shallow.defaultPrevented).toBe(false);

    Object.defineProperties(scroller, {
      clientWidth: { configurable: true, value: 500 },
      scrollWidth: { configurable: true, value: 500 },
      scrollLeft: { configurable: true, value: 0, writable: true },
    });
    scroller.dispatchEvent(new Event("scroll"));
    expect(scroller.hasAttribute("data-overflow")).toBe(false);
    wrapper.unmount();
    Object.defineProperty(window, "ResizeObserver", {
      configurable: true,
      value: originalResize,
    });
    Object.defineProperty(window, "MutationObserver", {
      configurable: true,
      value: originalMutation,
    });
  });

  it("warns when an end slot has no horizontal overflow region", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = track(
      mount(
        defineComponent({
          name: "FitToolbarEndOnlyHost",
          setup() {
            provideFitToolbar(toolbarContext(false));
            return () =>
              h(FitToolbarGroup, null, {
                end: () => h("button", { type: "button" }, "End"),
              });
          },
        }),
      ),
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`end` needs `overflow: "scroll"`'));
    expect(wrapper.find('[data-slot="fit-toolbar-group-end"]').exists()).toBe(false);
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
