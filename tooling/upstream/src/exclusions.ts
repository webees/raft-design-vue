/**
 * React-only plumbing whose behavior lives inline in the Vue component instead
 * of a one-to-one file. Keep this list explicit: a new upstream file must be
 * either ported or added here with a reason, never silently ignored.
 */
export const INTENTIONAL_UPSTREAM_EXCLUSIONS: Record<string, string[]> = {
  "scroll-area": ["gutters-binding.ts"],
  "virtual-list": [
    "ItemColumns.tsx",
    "VirtualListContext.ts",
    "hooks/use-memo-with-previous.ts",
    "hooks/use-layout-effect-with-previous.ts",
    "hooks/use-event-callback.ts",
    "hooks/use-latest-ref.ts",
    "hooks/use-non-passive-wheel.ts",
    "hooks/use-keyboard-scroll.ts",
    "hooks/use-non-virtual-content-resize.ts",
    "resize-observer/ResizeObserverWrapper.tsx",
    "resize-observer/resize-observer-delegate.ts",
  ],
  steps: [
    "otter-animation-visibility.ts",
    "ottie-assets/error.webp",
    "ottie-assets/finish.webp",
    "ottie-assets/process.webp",
    "ottie-assets/wait.webp",
  ],
};
