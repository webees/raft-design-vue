import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineComponent, nextTick } from "vue";

import Draggable from "./Draggable.vue";
import DragLift from "./DragLift.vue";
import DragScope from "./DragScope.vue";

describe("Draggable", () => {
  it("keeps caller semantics and starts no session while disabled", async () => {
    const wrapper = mount(
      defineComponent({
        components: { Draggable, DragLift, DragScope },
        template: `
          <DragScope>
            <Draggable
              id="item"
              disabled
              role="link"
              tabindex="-1"
              data-slot="custom-draggable"
            >
              Item
            </Draggable>
            <DragLift v-slot="{ active }">
              <span v-if="active" data-test="active">{{ active.id }}</span>
            </DragLift>
          </DragScope>
        `,
      }),
      { attachTo: document.body },
    );
    await nextTick();

    const item = wrapper.get("[data-drag-draggable]");
    expect(item.attributes()).toMatchObject({
      "aria-disabled": "true",
      "data-drag-id": "item",
      "data-slot": "custom-draggable",
      role: "link",
      tabindex: "-1",
    });

    const event = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      code: "Space",
    });
    item.element.dispatchEvent(event);
    await nextTick();
    expect(wrapper.find('[data-test="active"]').exists()).toBe(false);
    wrapper.unmount();
  });
});
