import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SegmentedControl,
  SegmentedControlCount,
  SegmentedControlItem,
  SegmentedControlLabel,
} from ".";
import { provideFitToolbar } from "../fit-toolbar/fit-toolbar-context";

const Control = defineComponent({
  props: {
    iconsOnlyBelow: { type: String, default: undefined },
    variant: { type: String as () => "default" | "on-frame", default: "default" },
    disabled: { type: Boolean, default: false },
  },
  setup(props) {
    const value = ref("grid");
    return () =>
      h(
        SegmentedControl,
        {
          modelValue: value.value,
          "onUpdate:modelValue": (next: string) => (value.value = next),
          iconsOnlyBelow: props.iconsOnlyBelow,
          variant: props.variant,
          disabled: props.disabled,
          "aria-label": "View",
        },
        () => [
          h(SegmentedControlItem, { value: "grid" }, () => [
            h("svg", { "data-testid": "grid-icon" }),
            h(SegmentedControlLabel, () => "Grid"),
          ]),
          h(SegmentedControlItem, { value: "list" }, () => [
            h("svg", { "data-testid": "list-icon" }),
            h(SegmentedControlLabel, () => "List"),
            h(SegmentedControlCount, () => "12"),
          ]),
        ],
      );
  },
});

describe("SegmentedControl", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("renders a horizontal radio group with labelled segments", () => {
    const wrapper = mount(Control);
    const root = wrapper.find("[data-slot=segmented-control]");
    expect(root.attributes("role")).toBe("radiogroup");
    expect(root.attributes("aria-label")).toBe("View");
    expect(root.attributes("data-slot")).toBe("segmented-control");
    expect(root.classes()).toContain("inline-flex");
    expect(wrapper.findAll("[data-slot=segmented-control-item]")).toHaveLength(2);
    expect(wrapper.find("[data-slot=segmented-control-label]").text()).toBe("Grid");
    expect(wrapper.find("[data-slot=segmented-control-count]").text()).toBe("12");
  });

  it("marks the selected segment and updates the model", async () => {
    const wrapper = mount(Control);
    const items = wrapper.findAll("[role=radio]");
    expect(items[0]?.attributes("data-state")).toBe("checked");
    expect(items[0]?.attributes("aria-checked")).toBe("true");
    await items[1]!.trigger("click");
    expect(items[1]?.attributes("data-state")).toBe("checked");
    expect(items[0]?.attributes("data-state")).toBe("unchecked");
  });

  it("supports the on-frame variant and disabled groups", () => {
    const wrapper = mount(Control, { props: { variant: "on-frame", disabled: true } });
    const root = wrapper.find("[data-slot=segmented-control]");
    expect(root.classes()).toContain("bg-fill-frame-medium");
    expect(root.attributes("data-disabled")).toBeDefined();
    expect(wrapper.findAll("[role=radio]")[0]?.attributes("disabled")).toBeDefined();
  });

  it("passes preset and measured icon-only modes to the root", () => {
    const preset = mount(Control, { props: { iconsOnlyBelow: "md" } });
    expect(preset.find("[data-slot=segmented-control]").classes().join(" ")).toContain("@max-md");

    const measured = mount(Control, { props: { iconsOnlyBelow: "auto" } });
    expect(measured.find("[data-slot=segmented-control]").classes().join(" ")).toContain(
      "data-[icons-only]",
    );
  });

  it("renders a disabled segment", () => {
    const wrapper = mount(SegmentedControl, {
      props: { modelValue: "a" },
      slots: {
        default: () => [
          h(SegmentedControlItem, { value: "a" }, () => "A"),
          h(SegmentedControlItem, { value: "b", disabled: true }, () => "B"),
        ],
      },
    });
    expect(wrapper.findAll("[role=radio]")[1]?.attributes("disabled")).toBeDefined();
  });

  it("lets callers override static slots", () => {
    const wrapper = mount(SegmentedControl, {
      attrs: { "data-slot": "custom-group" },
      props: { modelValue: "a" },
      slots: {
        default: () => [
          h(SegmentedControlItem, { value: "a", "data-slot": "custom-a" }, () => "A"),
          h(SegmentedControlItem, { value: "b" }, () => "B"),
        ],
      },
    });
    const radios = wrapper.findAll("[role=radio]");
    expect(wrapper.attributes("data-slot")).toBe("custom-group");
    expect(radios[0]?.attributes("data-slot")).toBe("custom-a");
  });

  it("anchors the icons-only tooltip to the radio element", async () => {
    vi.useFakeTimers();
    const wrapper = mount(Control, {
      props: { iconsOnlyBelow: "xs" },
      attachTo: document.body,
    });
    const radio = wrapper.find("[role=radio]");
    await radio.trigger("pointermove", { pointerType: "mouse" });
    await vi.advanceTimersByTimeAsync(800);
    expect(document.querySelector("[data-slot=tooltip-content]")?.textContent).toContain("Grid");
    wrapper.unmount();
    vi.useRealTimers();
  });

  it("marks controls inside a FitToolbar and never collapses labels on its own", () => {
    const InToolbar = defineComponent({
      setup() {
        provideFitToolbar({
          register: vi.fn(),
          unregister: vi.fn(),
          touch: vi.fn(),
          taken: () => false,
          more: () => [],
          moreShown: () => false,
          requestMeasure: vi.fn(),
        });
        return () => h(Control, { iconsOnlyBelow: "md" });
      },
    });
    const wrapper = mount(InToolbar);
    const root = wrapper.find("[data-slot=segmented-control]");
    expect(root.attributes("data-fit-needs-icon")).toBe("");
    expect(root.attributes("data-icons-only-preset")).toBeUndefined();
    expect(root.attributes("data-icons-only")).toBeUndefined();
  });

  it("keeps the checked segment in view when an overflowing track changes value", async () => {
    const callbacks: Array<() => void> = [];
    class FakeResizeObserver {
      constructor(callback: () => void) {
        callbacks.push(callback);
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const wrapper = mount(SegmentedControl, {
      props: { modelValue: "a", iconsOnlyBelow: "auto" },
      slots: {
        default: () => [
          h(SegmentedControlItem, { value: "a" }, () => "A"),
          h(SegmentedControlItem, { value: "b" }, () => "B"),
        ],
      },
    });
    await nextTick();
    await nextTick();
    const track = wrapper.element as HTMLElement;
    Object.defineProperty(track, "scrollWidth", { configurable: true, value: 240 });
    Object.defineProperty(track, "clientWidth", { configurable: true, value: 100 });
    Object.defineProperty(track, "scrollLeft", { configurable: true, writable: true, value: 0 });
    vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
      left: 0,
      width: 100,
    } as DOMRect);
    expect(callbacks.length).toBeGreaterThan(0);
    callbacks.at(-1)?.();
    await new Promise((resolve) => setTimeout(resolve, 20));
    await nextTick();
    expect(wrapper.attributes("data-overflowing")).toBe("");
    const radios = Array.from(track.querySelectorAll<HTMLElement>("[role=radio]"));
    for (const radio of radios) {
      vi.spyOn(radio, "getBoundingClientRect").mockReturnValue({
        left: 50,
        width: 120,
      } as DOMRect);
    }
    await wrapper.setProps({ modelValue: "b" });
    await nextTick();
    await nextTick();
    expect(track.scrollLeft).toBe(70);

    for (const radio of radios) {
      vi.spyOn(radio, "getBoundingClientRect").mockReturnValue({
        left: -10,
        width: 20,
      } as DOMRect);
    }
    await wrapper.setProps({ modelValue: "a" });
    await nextTick();
    await nextTick();
    expect(track.scrollLeft).toBe(60);
    vi.unstubAllGlobals();
  });

  it("ignores touch pointer moves and closes tooltips after leaving the grace area", async () => {
    vi.useFakeTimers();
    const wrapper = mount(Control, { props: { iconsOnlyBelow: "xs" } });
    const grid = wrapper.findAll("[role=radio]")[0]!;

    await grid.trigger("pointermove", { pointerType: "touch" });
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();

    await grid.trigger("pointermove", { pointerType: "mouse" });
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")).not.toBeNull();

    await grid.trigger("pointerleave", { clientX: 0, clientY: 0, pointerType: "mouse" });
    document.body.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: 500, clientY: 500 }),
    );
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();
    wrapper.unmount();
  });

  it("opens on focus and closes on blur, click or pointer down", async () => {
    vi.useFakeTimers();
    const wrapper = mount(Control, { props: { iconsOnlyBelow: "xs" } });
    const grid = wrapper.findAll("[role=radio]")[0]!;

    await grid.trigger("focus");
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")?.textContent).toContain("Grid");

    await grid.trigger("blur");
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();

    await grid.trigger("focus");
    await vi.advanceTimersByTimeAsync(900);
    await grid.trigger("pointerdown", { pointerType: "mouse" });
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();

    await grid.trigger("focus");
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();

    document.dispatchEvent(new Event("pointerup"));
    await vi.advanceTimersByTimeAsync(2);
    await grid.trigger("focus");
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")).not.toBeNull();

    await grid.trigger("click");
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();
    wrapper.unmount();
  });

  it("does not attach tooltip handlers while the control is disabled", async () => {
    vi.useFakeTimers();
    const wrapper = mount(Control, { props: { iconsOnlyBelow: "xs", disabled: true } });
    const grid = wrapper.findAll("[role=radio]")[0]!;

    await grid.trigger("pointermove", { pointerType: "mouse" });
    await grid.trigger("focus");
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();
    wrapper.unmount();
  });
});
