import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  useId,
  watch,
  type MaybeRefOrGetter,
  type VNode,
} from "vue";

import {
  useFitToolbar,
  type FitItemRegistration,
  type FitStep,
  type FitSteps,
} from "./fit-toolbar-context";

export type FitItemOptions = {
  [K in FitStep]?: MaybeRefOrGetter<number | undefined>;
} & {
  /** What the item is in More's menu while it is there. */
  moreItem?: MaybeRefOrGetter<VNode | undefined>;
};

export function useFitItem(options: FitItemOptions = {}) {
  const context = useFitToolbar();
  const id = `fit-${useId()}`;
  const element = ref<HTMLElement | null>(null);
  const steps = computed<FitSteps>(() => ({
    wrap: toValue(options.wrap),
    collapse: toValue(options.collapse),
    more: toValue(options.more),
    label: toValue(options.label),
    plus: toValue(options.plus),
    tags: toValue(options.tags),
  }));
  const moreItem = () => toValue(options.moreItem);
  const registry: FitItemRegistration = {
    id,
    get steps() {
      return steps.value;
    },
    moreItem: moreItem(),
    element: element.value,
  };

  onMounted(() => {
    registry.element = element.value;
    context.register(registry);
  });
  onBeforeUnmount(() => context.unregister(id));
  watch(element, (node) => {
    registry.element = node;
    context.requestMeasure();
  });
  watch(moreItem, (item) => {
    registry.moreItem = item;
    context.touch(id);
  });
  watch(steps, () => context.requestMeasure());

  const declared = computed(() =>
    Object.entries(steps.value)
      .filter(([, order]) => order !== undefined)
      .map(([step, order]) => `${step}:${order}`)
      .join(" "),
  );

  return {
    id,
    ref: element,
    props: computed(() => ({
      "data-fit-id": id,
      "data-fit-steps": declared.value || undefined,
    })),
    taken: (step: FitStep) => context.taken(id, step),
  };
}
