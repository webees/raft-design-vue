import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick, ref, type PropType } from "vue";

import Draggable from "./Draggable.vue";
import DragLift from "./DragLift.vue";
import DragRefusalHint from "./DragRefusalHint.vue";
import DragRemeasure from "./DragRemeasure.vue";
import DragScope from "./DragScope.vue";
import { PortalContainerProvider } from "../../lib/portal-container";

const Host = defineComponent({
  components: { Draggable, DragLift, DragScope },
  template: `
    <DragScope>
      <Draggable id="a"><span>Item A</span></Draggable>
      <DragLift v-slot="{ active }">
        <span v-if="active" data-test="lifted">{{ active.id }}</span>
      </DragLift>
    </DragScope>
  `,
});

const lifted = () => document.querySelector('[data-test="lifted"]');

const PortalHost = defineComponent({
  components: {
    Draggable,
    DragLift,
    DragRefusalHint,
    DragRemeasure,
    DragScope,
    PortalContainerProvider,
  },
  props: { container: { type: Object as PropType<HTMLElement>, required: true } },
  setup() {
    return { version: ref(0) };
  },
  template: `
    <PortalContainerProvider :container="container">
      <DragScope>
        <Draggable id="a"><span>Item A</span></Draggable>
        <DragRemeasure :version="version" />
        <DragLift v-slot="{ active }">
          <span v-if="active" data-test="lifted">{{ active.id }}</span>
        </DragLift>
        <DragRefusalHint message="Not here" />
      </DragScope>
    </PortalContainerProvider>
  `,
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-dragging");
});

describe("DragLift", () => {
  it("keeps the overlay content alive while the drop glides home", async () => {
    vi.useFakeTimers();
    const wrapper = mount(Host, { attachTo: document.body });
    const draggable = wrapper.get("[data-drag-draggable]");

    await draggable.trigger("keydown", { code: "Space" });
    expect(lifted()).not.toBeNull();

    await draggable.trigger("keydown", { code: "Space" });
    await nextTick();
    expect(lifted()).not.toBeNull();

    await vi.advanceTimersByTimeAsync(200);
    await nextTick();
    expect(lifted()).toBeNull();
    wrapper.unmount();
  });

  it("uses the provided portal container and remeasures without cancelling the drag", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const wrapper = mount(PortalHost, {
      attachTo: document.body,
      props: { container },
    });
    const draggable = wrapper.get("[data-drag-draggable]");

    await draggable.trigger("keydown", { code: "Space" });
    await nextTick();
    expect(container.querySelector('[data-test="lifted"]')).not.toBeNull();
    expect(container.querySelector("[data-slot=drag-refusal-hint]")).not.toBeNull();

    wrapper.vm.version += 1;
    await nextTick();
    expect(lifted()).not.toBeNull();

    await draggable.trigger("keydown", { code: "Space" });
    wrapper.unmount();
  });
});
