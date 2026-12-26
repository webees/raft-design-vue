import { cn } from "./cn";
import { tv as tvBase } from "tailwind-variants/lite";
import type { TVLite, VariantProps } from "tailwind-variants/lite";

type SlotFunction = (props?: unknown) => string;
type RuntimeRecipeResult = string | Record<string, SlotFunction> | null | undefined;
type RuntimeRecipeFunction = ((props?: unknown) => RuntimeRecipeResult) & Record<string, unknown>;
type WrappedRecipeFunction = ((props?: unknown) => RuntimeRecipeResult) & Record<string, unknown>;

export const tv = ((options: unknown) => {
  const recipe = tvBase(
    options as unknown as Parameters<typeof tvBase>[0],
  ) as unknown as RuntimeRecipeFunction;

  const wrappedRecipe = ((props?: unknown) => {
    const result = recipe(props);
    if (result == null || typeof result === "string") return cn(result);
    return Object.fromEntries(
      Object.entries(result).map(([slotName, slot]) => [
        slotName,
        (slotProps?: unknown) => cn(slot(slotProps)),
      ]),
    ) as Record<string, SlotFunction>;
  }) as unknown as WrappedRecipeFunction;

  return Object.assign(wrappedRecipe, recipe);
}) as unknown as TVLite;

export type { VariantProps };
