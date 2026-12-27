// @vitest-environment node
import { expect, it } from "vitest";
import { createSSRApp, defineComponent, h } from "vue";
import { renderToString } from "vue/server-renderer";

import Draggable from "./Draggable.vue";
import DragLift from "./DragLift.vue";
import DragRefusalHint from "./DragRefusalHint.vue";
import DragRemeasure from "./DragRemeasure.vue";
import DragScope from "./DragScope.vue";

it("renders drag primitives without browser globals", async () => {
  const App = defineComponent({
    setup: () => () =>
      h(DragScope, null, {
        default: () => [
          h(Draggable, { id: "a" }, { default: () => [h("span", "Item A")] }),
          h(DragLift),
          h(DragRefusalHint),
          h(DragRemeasure, { version: 0 }),
        ],
      }),
  });

  const html = await renderToString(createSSRApp(App));
  expect(html).toContain("data-drag-draggable");
  expect(html).toContain('data-slot="drag-remeasure"');
});
