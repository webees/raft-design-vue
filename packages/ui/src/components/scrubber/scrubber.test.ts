import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  Scrubber,
  ScrubberBuffered,
  ScrubberControl,
  ScrubberDraftMarker,
  ScrubberIndicator,
  ScrubberMarker,
  ScrubberMarkers,
  ScrubberThumb,
} from "./index";

function renderScrubber(props: {
  value?: number;
  max?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  onValueCommitted?: (value: number) => void;
  onKeydown?: (event: KeyboardEvent) => void;
}) {
  return mount({
    components: {
      Scrubber,
      ScrubberBuffered,
      ScrubberControl,
      ScrubberDraftMarker,
      ScrubberIndicator,
      ScrubberMarker,
      ScrubberMarkers,
      ScrubberThumb,
    },
    data: () => ({
      value: props.value ?? 42.567,
      max: props.max ?? 135,
      disabled: props.disabled ?? false,
      onValueChange: props.onValueChange,
      onValueCommitted: props.onValueCommitted,
      onKeydown: props.onKeydown,
    }),
    template: `
      <Scrubber :value="value" :max="max" :disabled="disabled" :on-value-change="onValueChange" :on-value-committed="onValueCommitted">
        <ScrubberMarkers>
          <ScrubberMarker :value="27" aria-label="Comment at 0:27.000" />
          <ScrubberDraftMarker :value="67.5" aria-label="Your draft at 1:07.500" />
        </ScrubberMarkers>
        <ScrubberControl>
          <ScrubberBuffered :value="67.5" />
          <ScrubberIndicator />
          <ScrubberThumb aria-label="Seek" @keydown="onKeydown" />
        </ScrubberControl>
      </Scrubber>
    `,
  });
}

describe("Scrubber", () => {
  it("renders the slider, markers, buffered range and thumb", () => {
    const wrapper = renderScrubber({});
    const thumb = wrapper.find('[role="slider"]');
    expect(thumb.attributes("aria-label")).toBe("Seek");
    expect(thumb.attributes("aria-valuetext")).toBe("0:42.567");
    expect(thumb.attributes("aria-valuemax")).toBe("135");

    const marker = wrapper.find('[data-slot="scrubber-marker"]');
    expect(marker.attributes("aria-label")).toBe("Comment at 0:27.000");
    expect((marker.element as HTMLElement).style.left).toBe("20%");
    const draft = wrapper.find('[data-slot="scrubber-draft-marker"]');
    expect((draft.element as HTMLElement).style.left).toBe("50%");
    expect(draft.classes()).toContain("bg-transparent");
    expect(
      (wrapper.find('[data-slot="scrubber-buffered"]').element as HTMLElement).style.width,
    ).toBe("50%");
  });

  it("moves 5 seconds with an arrow key and 10 with Shift, within the length", async () => {
    const onValueChange = vi.fn();
    const wrapper = renderScrubber({ value: 132, onValueChange });
    const thumb = wrapper.find('[role="slider"]');
    await thumb.trigger("keydown", { key: "ArrowLeft" });
    expect(onValueChange).toHaveBeenLastCalledWith(127);
    await thumb.trigger("keydown", { key: "ArrowLeft", shiftKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith(122);
    await thumb.trigger("keydown", { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenLastCalledWith(135);
  });

  it("honours a prevented keydown without falling through to the slider step", async () => {
    const onValueChange = vi.fn();
    const wrapper = renderScrubber({
      value: 42.567,
      onValueChange,
      onKeydown: (event) => event.preventDefault(),
    });
    await wrapper.get('[role="slider"]').trigger("keydown", { key: "ArrowLeft" });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("stays disabled at zero when duration and value are unknown", async () => {
    const wrapper = renderScrubber({
      value: Number.NaN,
      max: Number.NaN,
    });
    const thumb = wrapper.get('[role="slider"]');
    await nextTick();
    expect(thumb.attributes("aria-valuenow")).toBe("0");
    expect(thumb.attributes("aria-valuemax")).toBe("1");
    expect(thumb.attributes("aria-valuetext")).toBe("0:00.000");
    expect(thumb.attributes("data-disabled")).toBeDefined();
  });

  it("clamps an out-of-range value before stepping and notifies commit", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const wrapper = renderScrubber({
      value: 200,
      max: 100,
      onValueChange,
      onValueCommitted,
    });
    const thumb = wrapper.get('[role="slider"]');
    await nextTick();
    expect(thumb.attributes("aria-valuenow")).toBe("100");
    expect(thumb.attributes("aria-valuetext")).toBe("1:40.000");
    await thumb.trigger("keydown", { key: "ArrowLeft" });
    expect(onValueChange).toHaveBeenLastCalledWith(95);
    expect(onValueCommitted).toHaveBeenLastCalledWith(95);
  });

  it("mirrors disabled state on the control", () => {
    const wrapper = renderScrubber({ disabled: true });
    expect(wrapper.get('[data-slot="scrubber-control"]').attributes("data-disabled")).toBe("");
  });

  it("keeps computed positions ahead of caller styles", () => {
    const wrapper = mount({
      components: {
        Scrubber,
        ScrubberBuffered,
        ScrubberControl,
        ScrubberMarker,
        ScrubberMarkers,
        ScrubberThumb,
      },
      template: `
        <Scrubber :value="5" :max="10">
          <ScrubberMarkers>
            <ScrubberMarker :value="5" style="left: 1px; color: red" />
          </ScrubberMarkers>
          <ScrubberControl>
            <ScrubberBuffered :value="5" style="width: 1px; color: red" />
            <ScrubberThumb aria-label="Seek" />
          </ScrubberControl>
        </Scrubber>
      `,
    });
    const marker = wrapper.get('[data-slot="scrubber-marker"]').element as HTMLElement;
    const buffered = wrapper.get('[data-slot="scrubber-buffered"]').element as HTMLElement;
    expect(marker.style.left).toBe("50%");
    expect(marker.style.color).toBe("red");
    expect(buffered.style.width).toBe("50%");
    expect(buffered.style.color).toBe("red");
  });

  it("preserves caller slot names and attributes", () => {
    const wrapper = mount({
      components: {
        Scrubber,
        ScrubberBuffered,
        ScrubberControl,
        ScrubberIndicator,
        ScrubberMarker,
        ScrubberMarkers,
        ScrubberThumb,
      },
      template: `
        <Scrubber :value="5" :max="10" data-slot="custom-root">
          <ScrubberMarkers data-slot="custom-markers">
            <ScrubberMarker :value="5" data-slot="custom-marker" />
          </ScrubberMarkers>
          <ScrubberControl data-slot="custom-control">
            <ScrubberBuffered :value="6" data-slot="custom-buffered" aria-hidden="false" />
            <ScrubberIndicator data-slot="custom-indicator" />
            <ScrubberThumb aria-label="Seek" aria-valuetext="custom" />
          </ScrubberControl>
        </Scrubber>
      `,
    });

    expect(wrapper.get('[data-slot="custom-root"]').classes()).toContain("relative");
    expect(wrapper.get('[data-slot="custom-markers"]').classes()).toContain("relative");
    expect(wrapper.get('[data-slot="custom-marker"]').attributes("type")).toBe("button");
    expect(wrapper.get('[data-slot="custom-control"]').classes()).toContain("relative");
    expect(wrapper.get('[data-slot="custom-buffered"]').attributes("aria-hidden")).toBe("false");
    expect(wrapper.get('[data-slot="custom-indicator"]').classes()).toContain("bg-info");
    expect(wrapper.get('[role="slider"]').attributes("aria-valuetext")).toBe("custom");
  });
});
