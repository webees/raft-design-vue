import {
  DrawerDescription as RekaDrawerDescription,
  DrawerHandle as RekaDrawerHandle,
  DrawerTitle as RekaDrawerTitle,
  DrawerTrigger as RekaDrawerTrigger,
} from "reka-ui";
import type { Component } from "vue";

import { createSlotComponent } from "../../lib/create-slot-component";
import { kebabCase, rekaPart } from "../../lib/slot-part";
import { useDrawerRecipe } from "./drawer-context";
import type { drawer } from "./drawer.recipe";

type DrawerStyles = ReturnType<typeof drawer>;

const part = (
  name: string,
  style: (styles: DrawerStyles, className?: string) => string,
  tag: string | Component = "div",
  dataSlot = kebabCase(name),
  helperText?: string,
) =>
  createSlotComponent({
    name: `Raft${name}`,
    tag,
    dataSlot,
    as: false,
    helperText,
    context: () => useDrawerRecipe(),
    classes: (className, styles) => style(styles.value, className),
  });

export const DrawerDescription = part(
  "DrawerDescription",
  (styles, className) => styles.description({ class: className }),
  RekaDrawerDescription,
  "drawer-description",
  "DrawerDescription",
);
export const DrawerFooter = part("DrawerFooter", (styles, className) =>
  styles.footer({ class: className }),
);
export const DrawerHandle = part(
  "DrawerHandle",
  (styles, className) => styles.swipeHandle({ class: className }),
  RekaDrawerHandle,
  "drawer-swipe-handle",
);
export const DrawerHeader = part("DrawerHeader", (styles, className) =>
  styles.header({ class: className }),
);
export const DrawerTitle = part(
  "DrawerTitle",
  (styles, className) => styles.title({ class: className }),
  RekaDrawerTitle,
);
export const DrawerTrigger = rekaPart("RaftDrawerTrigger", RekaDrawerTrigger, "drawer-trigger");
