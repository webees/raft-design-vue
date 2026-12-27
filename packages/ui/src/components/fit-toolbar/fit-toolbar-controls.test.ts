import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref, type VNode, type VNodeChild } from "vue";

import TooltipProvider from "../tooltip/TooltipProvider.vue";
import FitToolbarButton from "./FitToolbarButton.vue";
import FitToolbarMore from "./FitToolbarMore.vue";
import FitToolbarMoreItems from "./FitToolbarMoreItems.vue";
import FitToolbarPicker from "./FitToolbarPicker.vue";
import FitToolbarSplitButton from "./FitToolbarSplitButton.vue";
import {
  provideFitToolbar,
  type FitItemRegistration,
  type FitStep,
  type FitToolbarContext,
} from "./fit-toolbar-context";
import { useFitMore } from "./use-fit-more";

const mounted: ReturnType<typeof mount>[] = [];

function toolbarState() {
  const taken = ref(new Set<FitStep>());
  const more = ref<VNode[]>([]);
  const moreShown = ref(false);
  const requestMeasure = vi.fn();
  const registered: FitItemRegistration[] = [];
  const context: FitToolbarContext = {
    register: (item) => registered.push(item),
    unregister: vi.fn(),
    touch: vi.fn(),
    taken: (_id, step) => taken.value.has(step),
    more: () => more.value,
    moreShown: () => moreShown.value,
    requestMeasure,
  };
  return { context, more, moreShown, registered, requestMeasure, taken };
}

function mountWithToolbar(render: () => VNodeChild, context: FitToolbarContext) {
  const wrapper = mount(
    defineComponent({
      setup() {
        provideFitToolbar(context);
        return () => h(TooltipProvider, null, { default: render });
      },
    }),
    { attachTo: document.body },
  );
  mounted.push(wrapper);
  return wrapper;
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
});

describe("FitToolbar controls", () => {
  it("collapses button labels, icons and plus forms from contextual steps", async () => {
    const state = toolbarState();
    const wrapper = mountWithToolbar(
      () =>
        h(
          FitToolbarButton,
          {
            label: "Create agent",
            labelOrder: 1,
            plusOrder: 2,
            moreOrder: 3,
            class: "caller-button",
          },
          {
            icon: () => h("svg", { "data-testid": "full-icon" }),
            "collapsed-icon": () => h("svg", { "data-testid": "compact-icon" }),
            default: () => "Create",
          },
        ),
      state.context,
    );
    await nextTick();

    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("Create agent");
    expect(button.attributes("data-slot")).toBe("fit-toolbar-button");
    expect(button.classes()).toContain("caller-button");
    expect(button.text()).toContain("Create");
    expect(wrapper.find('[data-testid="full-icon"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="compact-icon"]').exists()).toBe(true);
    expect(wrapper.find('[data-slot="fit-toolbar-button-plus"]').exists()).toBe(true);
    expect(button.attributes("data-fit-label")).toBeUndefined();
    expect(state.registered).toHaveLength(1);
    expect(state.registered[0]?.steps).toMatchObject({ label: 1, plus: 2, more: 3 });

    state.taken.value = new Set<FitStep>(["label", "plus", "more"]);
    await nextTick();

    expect(button.attributes("data-fit-label")).toBe("");
    expect(button.attributes("data-fit-plus")).toBe("");
    expect(button.attributes("data-fit-more")).toBe("");
  });

  it("exposes overflow entries reactively through More and useFitMore", async () => {
    const state = toolbarState();
    const MoreProbe = defineComponent({
      setup() {
        const more = useFitMore();
        return () =>
          h(
            "output",
            { "data-testid": "more-state" },
            more.props.value["data-fit-shown"] === "" ? "shown" : "hidden",
          );
      },
    });
    const Host = defineComponent({
      setup() {
        provideFitToolbar(state.context);
        return () =>
          h(TooltipProvider, null, {
            default: () => [
              h(FitToolbarMore, { label: "More actions" }),
              h(FitToolbarMoreItems, null, {
                default: ({ items }: { items: VNode[] }) =>
                  h("div", { "data-testid": "overflow-items" }, items),
              }),
              h(MoreProbe),
            ],
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    await nextTick();

    const trigger = wrapper.get('[data-slot="fit-toolbar-more"]');
    expect(trigger.attributes("aria-label")).toBe("More actions");
    expect(trigger.attributes("data-fit-shown")).toBeUndefined();
    expect(wrapper.get('[data-testid="more-state"]').text()).toBe("hidden");

    state.moreShown.value = true;
    state.more.value = [h("span", { "data-testid": "archive" }, "Archive")];
    await nextTick();

    expect(trigger.attributes("data-fit-shown")).toBe("");
    expect(wrapper.get('[data-testid="more-state"]').text()).toBe("shown");
    expect(wrapper.get('[data-testid="archive"]').text()).toBe("Archive");
  });

  it("renders picker values, accessible names and disabled state", async () => {
    const state = toolbarState();
    const wrapper = mountWithToolbar(
      () =>
        h(FitToolbarPicker, {
          label: "Assignee",
          value: "Ada",
          name: "Assign work",
          disabled: true,
          class: "caller-picker",
        }),
      state.context,
    );
    await nextTick();

    const trigger = wrapper.get("button");
    expect(trigger.attributes("aria-label")).toBe("Assign work");
    expect(trigger.attributes("data-slot")).toBe("fit-toolbar-picker");
    expect(trigger.attributes("disabled")).toBeDefined();
    expect(trigger.classes()).toContain("caller-picker");
    expect(wrapper.get('[data-slot="fit-toolbar-picker-value"]').text()).toBe("Ada");
    expect(wrapper.find('[data-slot="fit-toolbar-picker-chevron"] svg').exists()).toBe(true);
  });

  it("forwards split-button menu clicks and group disabled state", async () => {
    const state = toolbarState();
    const disabled = ref(true);
    const onMenu = vi.fn();
    const wrapper = mountWithToolbar(
      () =>
        h(
          FitToolbarSplitButton,
          {
            label: "Create agent",
            groupLabel: "Create actions",
            menuLabel: "More creation options",
            plusOrder: 2,
            disabled: disabled.value,
            onMenu,
          },
          {
            icon: () => h("svg", { "data-testid": "split-icon" }),
            default: () => "Create",
          },
        ),
      state.context,
    );
    await nextTick();

    const group = wrapper.get('[role="group"]');
    const main = wrapper.get('[data-slot="fit-toolbar-split-main"]');
    const menu = wrapper.get('[data-slot="fit-toolbar-split-menu"]');

    expect(group.attributes("aria-label")).toBe("Create actions");
    expect(group.attributes("data-fit-split")).toBe("");
    expect(main.attributes("disabled")).toBeDefined();
    expect(menu.attributes("disabled")).toBeDefined();
    expect(main.text()).toContain("Create");
    expect(main.find('[data-slot="fit-toolbar-button-plus"]').exists()).toBe(true);
    expect(menu.attributes("aria-label")).toBe("More creation options");

    await menu.trigger("click");
    expect(onMenu).not.toHaveBeenCalled();

    disabled.value = false;
    await nextTick();
    await menu.trigger("click");
    expect(onMenu).toHaveBeenCalledOnce();
    expect(onMenu.mock.calls[0]?.[0]).toBeInstanceOf(MouseEvent);
  });
});
