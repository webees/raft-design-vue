import { ChevronDown } from "lucide-vue-next";
import {
  ComboboxGroup as RekaComboboxGroup,
  ComboboxLabel as RekaComboboxLabel,
  ComboboxSeparator as RekaComboboxSeparator,
} from "reka-ui";
import { h, type Component, type VNodeChild } from "vue";

import { cn } from "../../lib/cn";
import { createSlotComponent } from "../../lib/create-slot-component";
import { combobox } from "./combobox.recipe";
import { provideComboboxInputOwner } from "./combobox-context";

const classPart = (
  name: string,
  tag: string | Component,
  dataSlot: string,
  style: (className: string | undefined) => string,
  setup?: () => void,
  extra: { staticAttrs?: Record<string, string>; fallback?: () => VNodeChild } = {},
) =>
  createSlotComponent<void, { className?: string }>({
    name: `Raft${name}`,
    tag,
    dataSlot,
    as: false,
    context: setup,
    props: { className: { type: String, default: undefined } },
    classes: (classValue, _context, props) => cn(style(props.className), classValue),
    ...extra,
  });

export const ComboboxCollection = classPart(
  "ComboboxCollection",
  "div",
  "combobox-collection",
  (className) => cn("contents", className),
);
export const ComboboxControl = classPart(
  "ComboboxControl",
  "div",
  "combobox-control",
  (className) => combobox().control({ className }),
  () => provideComboboxInputOwner("control"),
);
export const ComboboxGroup = classPart(
  "ComboboxGroup",
  RekaComboboxGroup,
  "combobox-group",
  (className) => cn("py-1", className),
);
export const ComboboxGroupLabel = classPart(
  "ComboboxGroupLabel",
  "div",
  "combobox-group-label",
  (className) => combobox().groupLabel({ className }),
);
export const ComboboxHeader = classPart("ComboboxHeader", "div", "combobox-header", (className) =>
  combobox().header({ className }),
);
export const ComboboxInputGroup = classPart(
  "ComboboxInputGroup",
  "div",
  "combobox-input-group",
  (className) => combobox().inputGroup({ className }),
  () => provideComboboxInputOwner("group"),
);
export const ComboboxLabel = classPart(
  "ComboboxLabel",
  RekaComboboxLabel,
  "combobox-label",
  (className) => combobox().label({ className }),
);
export const ComboboxRow = classPart("ComboboxRow", "div", "combobox-row", (className) =>
  cn("flex min-w-0 items-center gap-2", className),
);
export const ComboboxSeparator = classPart(
  "ComboboxSeparator",
  RekaComboboxSeparator,
  "combobox-separator",
  (className) => combobox().separator({ className }),
);
export const ComboboxTriggerIndicator = classPart(
  "ComboboxTriggerIndicator",
  "span",
  "combobox-trigger-indicator",
  (className) => combobox().triggerIndicator({ className }),
  undefined,
  {
    staticAttrs: { "data-picker-trigger-indicator": "" },
    fallback: () => h(ChevronDown),
  },
);
