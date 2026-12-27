import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import FitToolbar from "./FitToolbar.vue";
import {
  FIT_SEARCH_MAX_LEAST,
  STEPS,
  fitPlaceholder,
  keepsArrow,
  measure,
  readingOrder,
} from "./fit-toolbar-measure";

const rect = (left: number, top: number, width: number, height = 10) =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

function show(element: Element, box = rect(0, 0, 10)) {
  Object.defineProperty(element, "getClientRects", { configurable: true, value: () => [box] });
  Object.defineProperty(element, "getBoundingClientRect", { configurable: true, value: () => box });
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("fit toolbar steps", () => {
  it("gives way label, more, collapse, wrap, plus", () => {
    expect(STEPS).toEqual(["tags", "label", "more", "collapse", "wrap", "plus"]);
  });

  it("caps a search's measured least width", () => {
    expect(FIT_SEARCH_MAX_LEAST).toBe(120);
  });
});

describe("readingOrder", () => {
  it("keeps shown controls in DOM order and leaves out hidden ones", () => {
    const root = document.createElement("div");
    const first = document.createElement("button");
    const hidden = document.createElement("button");
    const inert = document.createElement("button");
    const disabled = document.createElement("button");
    hidden.setAttribute("aria-hidden", "true");
    inert.setAttribute("inert", "");
    disabled.disabled = true;
    root.append(first, hidden, inert, disabled);
    document.body.append(root);
    for (const element of [first, hidden, inert, disabled]) {
      show(element);
    }

    expect(readingOrder(root)).toEqual([first]);
  });

  it("reads wrapped lines in the order they show, not the DOM's", () => {
    const root = document.createElement("div");
    const line = document.createElement("div");
    const first = document.createElement("button");
    const second = document.createElement("button");
    line.append(second, first);
    root.append(line);
    document.body.append(root);
    for (const element of [first, second]) {
      show(element);
    }
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      (element) =>
        ({
          display: "block",
          order: element === line ? "2" : "0",
        }) as CSSStyleDeclaration,
    );

    expect(readingOrder(root)).toEqual([second, first]);
  });
});

describe("keepsArrow", () => {
  it("keeps an arrow key while a text field's caret can move", () => {
    const input = document.createElement("input");
    input.value = "hello";
    input.setSelectionRange(2, 2);
    expect(keepsArrow(input, true)).toBe(true);
    expect(keepsArrow(input, false)).toBe(true);

    input.setSelectionRange(0, 0);
    expect(keepsArrow(input, false)).toBe(false);
    expect(keepsArrow(input, true)).toBe(true);

    input.setSelectionRange(5, 5);
    expect(keepsArrow(input, true)).toBe(false);
    expect(keepsArrow(input, false)).toBe(true);

    input.setSelectionRange(1, 3);
    expect(keepsArrow(input, true)).toBe(true);
  });

  it("lets arrows leave anything else", () => {
    expect(keepsArrow(document.createElement("button"), true)).toBe(false);
  });
});

describe("fitPlaceholder", () => {
  const width = (text: string) => text.length * 10;

  it("keeps the whole text when it fits", () => {
    expect(fitPlaceholder("Search", 100, width)).toBe("Search");
  });

  it("cuts at a word, then a character, then an ellipsis", () => {
    expect(fitPlaceholder("Search all tasks", 60, width)).toBe("Searc…");
    expect(fitPlaceholder("搜索所有任务", 25, width)).toBe("搜…");
    expect(fitPlaceholder("Search", 5, width)).toBe("");
  });
});

describe("measure", () => {
  it("gives way an item that has a step before one that has none", () => {
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      () =>
        ({
          paddingRight: "0px",
          paddingLeft: "0px",
          columnGap: "0px",
          display: "block",
          order: "0",
        }) as CSSStyleDeclaration,
    );
    const root = document.createElement("div");
    root.setAttribute("data-slot", "fit-toolbar");
    const item = document.createElement("button");
    item.setAttribute("data-fit-id", "a");
    item.setAttribute("data-fit-steps", "more:0");
    const plain = document.createElement("button");
    plain.setAttribute("data-fit-id", "b");
    const trigger = document.createElement("button");
    trigger.setAttribute("data-fit-more-trigger", "");
    root.append(item, plain, trigger);
    document.body.append(root);

    show(root, rect(0, 0, 100));
    const children = [item, plain, trigger];
    children.forEach((child, index) => {
      show(child, rect(index * 60, 0, 60));
    });

    const applied = measure(root, false);
    expect(applied.more).toEqual(["a"]);
    expect(applied.items.get("a")).toEqual(new Set(["more"]));
    expect(applied.items.has("b")).toBe(false);
  });
});

describe("FitToolbar", () => {
  it("renders a toolbar and re-measures without throwing", async () => {
    const wrapper = mount(FitToolbar, {
      slots: { default: () => h("button", { type: "button" }, "Mine") },
    });
    expect(wrapper.attributes("role")).toBe("toolbar");
    expect(wrapper.attributes("data-slot")).toBe("fit-toolbar");
    wrapper.vm.measure();
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await wrapper.vm.$nextTick();
    wrapper.unmount();
  });

  it("keeps one tab stop and moves focus in reading order with looping", async () => {
    const wrapper = mount(FitToolbar, {
      attachTo: document.body,
      slots: {
        default: () =>
          h("div", { class: "group" }, [
            h("button", { id: "first", type: "button" }, "First"),
            h("button", { id: "second", type: "button" }, "Second"),
          ]),
      },
    });
    const first = wrapper.get("#first").element as HTMLButtonElement;
    const second = wrapper.get("#second").element as HTMLButtonElement;
    show(first, rect(0, 0, 40));
    show(second, rect(50, 0, 40));
    wrapper.vm.refresh();
    await nextTick();
    expect(first.tabIndex).toBe(0);
    expect(second.tabIndex).toBe(-1);

    const right = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    first.dispatchEvent(right);
    await nextTick();
    expect(right.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(second);
    expect(first.tabIndex).toBe(-1);
    expect(second.tabIndex).toBe(0);

    second.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(first);

    wrapper.unmount();
  });

  it("restores the first reading-order stop on the first Tab into the toolbar", async () => {
    const outside = document.createElement("button");
    document.body.append(outside);
    const wrapper = mount(FitToolbar, {
      attachTo: document.body,
      slots: {
        default: () =>
          h("div", [
            h("button", { id: "first", type: "button" }, "First"),
            h("button", { id: "second", type: "button" }, "Second"),
          ]),
      },
    });
    const first = wrapper.get("#first").element as HTMLButtonElement;
    const second = wrapper.get("#second").element as HTMLButtonElement;
    show(first, rect(0, 0, 40));
    show(second, rect(50, 0, 40));
    wrapper.vm.refresh();
    await nextTick();

    outside.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    second.dispatchEvent(new FocusEvent("focusin", { bubbles: true, relatedTarget: outside }));
    expect(document.activeElement).toBe(first);
    document.dispatchEvent(new KeyboardEvent("keyup", { key: "Tab" }));
    wrapper.unmount();
  });

  it("respects loopFocus, modifiers, radio groups, and orientation", async () => {
    const wrapper = mount(FitToolbar, {
      attachTo: document.body,
      props: { loopFocus: false },
      slots: {
        default: () =>
          h("div", [
            h("button", { id: "left", type: "button" }, "Left"),
            h("div", { role: "radiogroup" }, [
              h("button", { id: "radio-a", role: "radio", type: "button" }, "A"),
              h("button", { id: "radio-b", role: "radio", type: "button" }, "B"),
            ]),
            h("button", { id: "right", type: "button" }, "Right"),
          ]),
      },
    });
    const left = wrapper.get("#left").element as HTMLButtonElement;
    const right = wrapper.get("#right").element as HTMLButtonElement;
    const radio = wrapper.get("#radio-a").element as HTMLButtonElement;
    radio.tabIndex = -1;
    for (const [index, element] of [left, right, radio].entries()) {
      show(element, rect(index * 40, 0, 40));
    }
    wrapper.vm.refresh();
    await nextTick();
    expect(left.tabIndex).toBe(0);
    expect(right.tabIndex).toBe(-1);
    expect(radio.tabIndex).toBe(-1);

    right.focus();
    const boundary = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    right.dispatchEvent(boundary);
    expect(boundary.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(right);
    wrapper.unmount();

    const vertical = mount(FitToolbar, {
      attachTo: document.body,
      props: { orientation: "vertical" },
      slots: {
        default: () =>
          h("div", [
            h("button", { id: "a", type: "button" }, "A"),
            h("button", { id: "b", type: "button" }, "B"),
          ]),
      },
    });
    expect(vertical.attributes("aria-orientation")).toBe("vertical");
    const first = vertical.get("#a").element as HTMLButtonElement;
    const second = vertical.get("#b").element as HTMLButtonElement;
    show(first);
    show(second);
    vertical.vm.refresh();
    await nextTick();
    const down = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });
    first.focus();
    first.dispatchEvent(down);
    expect(document.activeElement).toBe(first);
    expect(down.defaultPrevented).toBe(false);
    vertical.unmount();
  });

  it("navigates in reading direction, keeps text arrows, and contains radio arrows", async () => {
    const wrapper = mount(FitToolbar, {
      attachTo: document.body,
      slots: {
        default: () =>
          h("div", [
            h("button", { id: "first", type: "button" }, "First"),
            h("input", { id: "field", value: "abc" }),
            h("div", { role: "radiogroup" }, [
              h("button", { id: "radio", role: "radio", type: "button" }, "Choice"),
            ]),
            h("button", { id: "last", type: "button" }, "Last"),
          ]),
      },
    });
    const root = wrapper.element as HTMLElement;
    const first = wrapper.get("#first").element as HTMLButtonElement;
    const field = wrapper.get("#field").element as HTMLInputElement;
    const radio = wrapper.get("#radio").element as HTMLButtonElement;
    const last = wrapper.get("#last").element as HTMLButtonElement;
    root.style.direction = "rtl";
    for (const element of [first, field, radio, last]) show(element);
    wrapper.vm.refresh();
    await nextTick();

    last.focus();
    const right = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    last.dispatchEvent(right);
    expect(right.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(radio);

    const altMove = new KeyboardEvent("keydown", {
      key: "ArrowLeft",
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    radio.dispatchEvent(altMove);
    expect(altMove.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(radio);

    const up = new KeyboardEvent("keydown", {
      key: "ArrowUp",
      bubbles: true,
      cancelable: true,
    });
    radio.dispatchEvent(up);
    expect(up.defaultPrevented).toBe(true);

    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
    const caret = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    field.dispatchEvent(caret);
    expect(caret.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(field);
    wrapper.unmount();
  });

  it("moves focus to the visible counterpart or More when the focused control gives way", async () => {
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      () =>
        ({
          borderRightWidth: "0px",
          columnGap: "0px",
          display: "block",
          order: "0",
          paddingLeft: "0px",
          paddingRight: "0px",
        }) as CSSStyleDeclaration,
    );
    const wrapper = mount(FitToolbar, {
      attachTo: document.body,
      slots: {
        default: () => [
          h("div", { id: "group" }, [
            h("div", { "data-slot": "fit-toolbar-group-items" }, [
              h(
                "button",
                {
                  "data-fit-id": "choice",
                  "data-fit-steps": "collapse:0",
                  id: "segment",
                  type: "button",
                },
                "Segment",
              ),
            ]),
            h("div", { "data-slot": "fit-toolbar-group-collapsed" }, [
              h(
                "button",
                {
                  "data-fit-id": "selected",
                  "data-fit-steps": "collapse:0",
                  id: "select",
                  type: "button",
                },
                "Select",
              ),
            ]),
          ]),
          h("button", { "data-fit-more-trigger": "", id: "more", type: "button" }, "More"),
        ],
      },
    });
    const segment = wrapper.get("#segment").element as HTMLButtonElement;
    const select = wrapper.get("#select").element as HTMLButtonElement;
    const more = wrapper.get("#more").element as HTMLButtonElement;
    show(wrapper.element, rect(0, 0, 1));
    show(segment);
    show(select);
    show(more);
    wrapper.vm.refresh();
    await nextTick();

    segment.focus();
    segment.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    Object.defineProperty(segment, "getClientRects", { value: () => [] });
    segment.setAttribute("data-fit-id", "choice-next");
    wrapper.vm.refresh();
    await nextTick();
    expect(document.activeElement).toBe(select);

    select.focus();
    select.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    Object.defineProperty(select, "getClientRects", { value: () => [] });
    select.setAttribute("data-fit-id", "select-next");
    wrapper.vm.refresh();
    await nextTick();
    expect(document.activeElement).toBe(more);
    wrapper.unmount();
  });

  it("re-measures when content or the containing region changes, and disconnects observers", async () => {
    const resizeCallbacks: ResizeObserverCallback[] = [];
    const mutations: MutationCallback[] = [];
    const resizeDisconnect = vi.fn();
    const mutationDisconnect = vi.fn();
    class ResizeObserverStub {
      constructor(callback: ResizeObserverCallback) {
        resizeCallbacks.push(callback);
      }
      observe = vi.fn();
      disconnect = resizeDisconnect;
    }
    class MutationObserverStub {
      constructor(callback: MutationCallback) {
        mutations.push(callback);
      }
      observe = vi.fn();
      disconnect = mutationDisconnect;
    }
    vi.stubGlobal("ResizeObserver", ResizeObserverStub);
    vi.stubGlobal("MutationObserver", MutationObserverStub);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      callback(0);
      return 1;
    });

    const wrapper = mount(FitToolbar, {
      attachTo: document.body,
      slots: {
        default: () => h("button", { type: "button" }, "Action"),
      },
    });
    const region = wrapper.element.parentElement!;
    vi.spyOn(region, "getBoundingClientRect").mockReturnValue(rect(0, 0, 320));
    const resize = resizeCallbacks[0]!;
    resize([], {} as ResizeObserver);
    resize([], {} as ResizeObserver);
    expect(wrapper.exists()).toBe(true);

    const addedNodes = document.querySelectorAll("button");
    const removedNodes = document.querySelectorAll(".absent");
    const mutation = mutations[0]!;
    mutation(
      [
        {
          addedNodes,
          attributeName: null,
          attributeNamespace: null,
          nextSibling: null,
          oldValue: null,
          previousSibling: null,
          removedNodes,
          target: wrapper.element,
          type: "childList",
        },
      ],
      {} as MutationObserver,
    );
    mutation(
      [
        {
          addedNodes,
          attributeName: null,
          attributeNamespace: null,
          nextSibling: null,
          oldValue: null,
          previousSibling: null,
          removedNodes,
          target: region,
          type: "childList",
        },
      ],
      {} as MutationObserver,
    );
    wrapper.unmount();
    expect(resizeDisconnect).toHaveBeenCalledOnce();
    expect(mutationDisconnect).toHaveBeenCalledOnce();
  });

  it("forwards keyboard and focus events once and lets a consumer cancel navigation", async () => {
    const onKeydown = vi.fn((event: KeyboardEvent) => event.preventDefault());
    const onFocus = vi.fn();
    const wrapper = mount(
      defineComponent({
        name: "FitToolbarListenerHost",
        setup() {
          return () =>
            h(
              FitToolbar,
              { onFocus, onKeydown },
              {
                default: () => [
                  h("button", { id: "first", type: "button" }, "First"),
                  h("button", { id: "second", type: "button" }, "Second"),
                ],
              },
            );
        },
      }),
      { attachTo: document.body },
    );
    const first = wrapper.get("#first").element as HTMLButtonElement;
    const second = wrapper.get("#second").element as HTMLButtonElement;
    show(first);
    show(second);
    first.focus();
    expect(onFocus).toHaveBeenCalledOnce();

    const right = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    first.dispatchEvent(right);
    expect(onKeydown).toHaveBeenCalledOnce();
    expect(right.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(onFocus).toHaveBeenCalledOnce();
    wrapper.unmount();
  });
});
