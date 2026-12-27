import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { defineComponent, Fragment, h, nextTick, reactive, ref, type PropType } from "vue";

import { PanelStack } from "./PanelStack";
import PanelStackBack from "./PanelStackBack.vue";
import PanelStackPage from "./PanelStackPage.vue";
import { formatPanelStack, parsePanelStack, type PanelStackChangeDetails } from "./panel-stack";

let reducedMotion = true;

beforeEach(() => {
  reducedMotion = true;
  window.matchMedia = ((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reducedMotion : false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const Profile = defineComponent({
  props: {
    initial: { type: Array as PropType<string[]>, default: () => [] },
  },
  emits: {
    stackChange: (stack: string[], details: PanelStackChangeDetails) => Boolean(stack || details),
    panelKeyDown: (key: string) => Boolean(key),
  },
  setup(props, { emit }) {
    const stack = ref<string[]>([...props.initial]);
    const change = (next: string[], details: PanelStackChangeDetails) => {
      emit("stackChange", next, details);
      stack.value = next;
    };
    const open = (next: string[]) => {
      stack.value = next;
    };
    return () =>
      h(
        "div",
        { onKeydown: (event: KeyboardEvent) => emit("panelKeyDown", event.key) },
        h(
          PanelStack,
          { stack: stack.value, onStackChange: change },
          {
            default: () => [
              h(PanelStackPage, null, {
                default: () => [
                  h("h2", null, "Ada"),
                  h("button", { type: "button", onClick: () => open(["skills"]) }, "Skills"),
                  h("button", { type: "button", onClick: () => open(["channels"]) }, "Channels"),
                ],
              }),
              h(
                PanelStackPage,
                { value: "skills" },
                {
                  default: () => [
                    h(PanelStackBack),
                    h("h2", null, "Skills"),
                    h(
                      "button",
                      { type: "button", onClick: () => open(["skills", "review"]) },
                      "Code review",
                    ),
                    h("input", { "aria-label": "Filter skills" }),
                  ],
                },
              ),
              h(
                PanelStackPage,
                { value: "review" },
                {
                  default: () => [h(PanelStackBack), h("h2", null, "Code review")],
                },
              ),
              h(
                PanelStackPage,
                { value: "channels" },
                {
                  default: () => [h(PanelStackBack), h("h2", null, "Channels")],
                },
              ),
            ],
          },
        ),
      );
  },
});

const pages = () => [...document.querySelectorAll<HTMLElement>('[data-slot="panel-stack-page"]')];
const current = () =>
  document.querySelector<HTMLElement>('[data-slot="panel-stack-page"][data-current]');
const findButton = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (el) => el.getAttribute("aria-label") === label || el.textContent?.trim() === label,
  );

const mountProfile = (initial: string[] = []) =>
  mount(Profile, { attachTo: document.body, props: { initial } });

describe("PanelStack", () => {
  test("collects pages through nested render arrays and fragments", () => {
    mount(PanelStack, {
      attachTo: document.body,
      props: { stack: ["skills"], onStackChange: vi.fn() },
      slots: {
        default: () => [
          h(PanelStackPage, { key: "root" }, { default: () => "Root" }),
          h(Fragment, { key: "nested" }, [
            [h(PanelStackPage, { key: "skills", value: "skills" }, { default: () => "Skills" })],
          ]),
        ],
      },
    });

    expect(pages()).toHaveLength(2);
    expect(current()?.textContent).toContain("Skills");
  });

  test("shows the root alone, then a pushed page over it, the root kept and inert", async () => {
    mountProfile();
    expect(pages()).toHaveLength(1);
    findButton("Skills")?.click();
    await nextTick();
    expect(pages()).toHaveLength(2);
    expect(current()?.textContent).toContain("Skills");
    const [root] = pages();
    expect(root?.hasAttribute("data-below")).toBe(true);
    expect(root?.hasAttribute("inert")).toBe(true);
    expect(current()?.hasAttribute("inert")).toBe(false);
  });

  test("moves focus to the pushed heading when a child button opened the page", async () => {
    mountProfile();
    const opener = findButton("Skills")!;
    opener.focus();
    opener.click();
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(current()?.querySelector("h2"));
  });

  test("still moves focus when the opener lives inside a portaled overlay", async () => {
    mountProfile();
    const opener = findButton("Skills")!;
    opener.focus();
    const overlay = document.createElement("div");
    overlay.setAttribute("data-raft-ui-overlay", "");
    overlay.tabIndex = -1;
    document.body.append(overlay);
    overlay.focus();
    opener.click();
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(current()?.querySelector("h2"));
  });

  test("bubbles focus and blur callbacks through descendants and active portals", async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    mount(PanelStack, {
      attachTo: document.body,
      props: { stack: [], onStackChange: vi.fn() },
      attrs: { onFocus, onBlur },
      slots: {
        default: () =>
          h(PanelStackPage, null, {
            default: () => [
              h("button", { type: "button" }, "First"),
              h("button", { type: "button" }, "Second"),
            ],
          }),
      },
    });
    const [first, second] = [...document.querySelectorAll<HTMLButtonElement>("button")];
    first?.focus();
    expect(onFocus).toHaveBeenCalledTimes(1);
    second?.focus();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onFocus).toHaveBeenCalledTimes(2);

    const overlay = document.createElement("div");
    overlay.setAttribute("data-raft-ui-overlay", "");
    overlay.tabIndex = -1;
    document.body.append(overlay);
    overlay.focus();
    expect(onBlur).toHaveBeenCalledTimes(2);
    expect(onFocus).toHaveBeenCalledTimes(3);

    const outside = document.createElement("button");
    document.body.append(outside);
    outside.focus();
    expect(onBlur).toHaveBeenCalledTimes(3);
    expect(onFocus).toHaveBeenCalledTimes(3);
  });

  test("tracks in-place mutations of a reactive stack array", async () => {
    const stack = reactive(["skills"]);
    mount(PanelStack, {
      attachTo: document.body,
      props: { stack, onStackChange: vi.fn() },
      slots: {
        default: () => [
          h(PanelStackPage, null, { default: () => h("h2", null, "Root") }),
          h(PanelStackPage, { value: "skills" }, { default: () => h("h2", null, "Skills") }),
          h(PanelStackPage, { value: "review" }, { default: () => h("h2", null, "Review") }),
        ],
      },
    });
    stack.push("review");
    await nextTick();
    await nextTick();
    const current = document.querySelector<HTMLElement>(
      "[data-slot=panel-stack-page][data-current]",
    );
    expect(current?.getAttribute("data-key")).toBe("2:review");
    expect(document.activeElement?.textContent).toBe("Review");
  });

  test("Back pops one page with reason back", async () => {
    const wrapper = mountProfile(["skills", "review"]);
    findButton("Back")?.click();
    await nextTick();
    expect(wrapper.emitted("stackChange")?.at(-1)).toEqual([["skills"], { reason: "back" }]);
    expect(current()?.textContent).toContain("Skills");
  });

  test("Escape pops one page at a time, then leaves the key to the panel", async () => {
    const wrapper = mountProfile(["skills", "review"]);
    const back = findButton("Back");
    const pressEscape = (target?: HTMLElement | null, init: KeyboardEventInit = {}) =>
      target?.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
          ...init,
        }),
      );
    pressEscape(back);
    await nextTick();
    expect(wrapper.emitted("stackChange")?.at(-1)).toEqual([["skills"], { reason: "escape" }]);
    expect(wrapper.emitted("panelKeyDown")).toBeUndefined();
    pressEscape(findButton("Back"));
    await nextTick();
    expect(wrapper.emitted("stackChange")?.at(-1)).toEqual([[], { reason: "escape" }]);
    expect(wrapper.emitted("panelKeyDown")).toBeUndefined();
    pressEscape(findButton("Skills"));
    await nextTick();
    expect(wrapper.emitted("stackChange")).toHaveLength(2);
    expect(wrapper.emitted("panelKeyDown")?.[0]).toEqual(["Escape"]);
  });

  test("Escape someone else handled, or typed during composition, doesn't pop", async () => {
    const wrapper = mountProfile(["skills"]);
    const field = document.querySelector<HTMLInputElement>('input[aria-label="Filter skills"]');
    field?.addEventListener("keydown", (event) => event.preventDefault());
    field?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    findButton("Back")?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
        isComposing: true,
      }),
    );
    await nextTick();
    expect(wrapper.emitted("stackChange")).toBeUndefined();
  });

  test("held Escape (key repeat) and an IME's Escape in Safari don't pop", async () => {
    const wrapper = mountProfile(["skills", "review"]);
    findButton("Back")?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
        repeat: true,
      }),
    );
    findButton("Back")?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
        keyCode: 229,
      }),
    );
    await nextTick();
    expect(wrapper.emitted("stackChange")).toBeUndefined();
  });

  test("a page without Back draws a warning, one with it does not", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      mountProfile(["skills"]);
      await nextTick();
      expect(warn).not.toHaveBeenCalled();
      document.body.innerHTML = "";
      mount(
        defineComponent({
          setup: () => () =>
            h(
              PanelStack,
              { stack: ["skills"], onStackChange: () => {} },
              {
                default: () => [
                  h(PanelStackPage, null, { default: () => h("h2", null, "Ada") }),
                  h(
                    PanelStackPage,
                    { value: "skills" },
                    {
                      default: () => h("h2", null, "Skills"),
                    },
                  ),
                ],
              },
            ),
        }),
        { attachTo: document.body },
      );
      await nextTick();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("has no PanelStackBack"));
    } finally {
      warn.mockRestore();
    }
  });

  test("with reduced motion, a popped page leaves at once", async () => {
    mountProfile(["skills", "review"]);
    findButton("Back")?.click();
    await nextTick();
    await nextTick();
    expect(pages()).toHaveLength(2);
    expect(document.querySelector("[data-exiting]")).toBeNull();
  });

  test("with motion, a popped page stays and slides out before it leaves", async () => {
    reducedMotion = false;
    vi.useFakeTimers();
    mountProfile(["skills", "review"]);
    findButton("Back")?.click();
    await nextTick();
    await nextTick();
    expect(pages()).toHaveLength(3);
    expect(document.querySelectorAll("[data-exiting]")).toHaveLength(1);
    vi.advanceTimersByTime(400);
    await nextTick();
    await nextTick();
    expect(pages()).toHaveLength(2);
  });

  test("waits for the slide transition and ignores unrelated transitions and duplicate pops", async () => {
    reducedMotion = false;
    const wrapper = mountProfile(["skills", "review"]);
    findButton("Back")?.click();
    findButton("Back")?.click();
    await nextTick();
    expect(wrapper.emitted("stackChange")).toHaveLength(1);
    const exiting = document.querySelector<HTMLElement>("[data-exiting]")!;
    const child = document.createElement("span");
    exiting.append(child);
    child.dispatchEvent(
      new TransitionEvent("transitionend", { propertyName: "translate", bubbles: true }),
    );
    expect(document.querySelector("[data-exiting]")).not.toBeNull();
    exiting.dispatchEvent(
      new TransitionEvent("transitionend", { propertyName: "opacity", bubbles: true }),
    );
    expect(document.querySelector("[data-exiting]")).not.toBeNull();
    exiting.dispatchEvent(
      new TransitionEvent("transitionend", { propertyName: "translate", bubbles: true }),
    );
    await nextTick();
    expect(document.querySelector("[data-exiting]")).toBeNull();
    wrapper.unmount();
  });

  test("the stack round-trips through one URL value", () => {
    expect(formatPanelStack(["skills", "skill:review"])).toBe("skills/skill%3Areview");
    expect(parsePanelStack(formatPanelStack(["skills", "skill:review"]))).toEqual([
      "skills",
      "skill:review",
    ]);
    expect(parsePanelStack("")).toEqual([]);
    expect(parsePanelStack(undefined)).toEqual([]);
  });
});
