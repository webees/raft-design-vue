import { defineComponent, h, nextTick, ref } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { commands } from "vitest/browser";
import { describe, expect, it } from "vitest";

import "../styles.css";
import { Button } from "../components/button";
import { DragScope, Draggable } from "../components/drag";
import { Input } from "../components/input";
import { Popover, PopoverContent, PopoverTrigger } from "../components/popover";
import { ResizableGroup, ResizableHandle, ResizablePanel } from "../components/resizable";
import { isChromium } from "./browser-engine";
import { auditEventListeners, collectHeap, frame, median, percentile } from "./performance-harness";

interface ScenarioResult extends Record<string, number | string> {
  name: string;
  samples: number;
  p50Ms: number;
  p95Ms: number;
}

const SAMPLES = 80;
const P95_BUDGET_MS = 150;
const LIFECYCLE_P95_BUDGET_MS = 500;

function round(value: number): number {
  return Number(value.toFixed(2));
}

function summarize(
  name: string,
  samples: number[],
  extra: Record<string, number | string> = {},
): ScenarioResult {
  return {
    name,
    samples: samples.length,
    p50Ms: round(median(samples)),
    p95Ms: round(percentile(samples, 0.95)),
    ...extra,
  };
}

describe.skipIf(!isChromium)("interaction performance in Chromium", () => {
  it("keeps typing, resize, drag, overlay lifecycle and theme costs bounded", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const heapBefore = await collectHeap();
    const report: ScenarioResult[] = [];

    async function measure(
      name: string,
      action: (samples: number[]) => Promise<Record<string, number | string> | undefined>,
    ): Promise<void> {
      const audit = auditEventListeners();
      const samples: number[] = [];
      let extra: Record<string, number | string> = {};
      let leftovers: string[] = [];
      try {
        extra = (await action(samples)) ?? {};
      } finally {
        await nextTick();
        leftovers = audit.active();
        audit.stop();
        container.replaceChildren();
      }
      expect(leftovers).toEqual([]);
      expect(samples.length).toBeGreaterThan(0);
      report.push(summarize(name, samples, extra));
    }

    try {
      await measure("typing", async (samples) => {
        const value = ref("");
        const TypingHost = defineComponent({
          setup() {
            return () =>
              h(Input, {
                "aria-label": "Performance typing input",
                value: value.value,
                onInput: (event: Event) => {
                  value.value = (event.target as HTMLInputElement).value;
                },
              });
          },
        });
        const wrapper = mount(TypingHost, { attachTo: container });
        const input = wrapper.get("input").element as HTMLInputElement;
        input.focus();
        try {
          for (let index = 0; index < 240; index += 1) {
            const started = performance.now();
            input.value = `${input.value}x`;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            await nextTick();
            input.getBoundingClientRect();
            samples.push(performance.now() - started);
          }
          expect(value.value.length).toBe(240);
          return { characters: value.value.length };
        } finally {
          wrapper.unmount();
        }
      });
      expect(report.at(-1)?.p95Ms).toBeLessThan(P95_BUDGET_MS);

      await measure("resize", async (samples) => {
        const ResizeHost = defineComponent({
          setup() {
            return () =>
              h(
                ResizableGroup,
                {
                  orientation: "horizontal",
                  style: { height: "200px", width: "640px" },
                },
                () => [
                  h(ResizablePanel, { defaultSize: 50 }, () => "Left"),
                  h(ResizableHandle, { ariaLabel: "Resize panels" }),
                  h(ResizablePanel, { defaultSize: 50 }, () => "Right"),
                ],
              );
          },
        });
        const wrapper = mount(ResizeHost, { attachTo: container });
        const handle = wrapper.get('[data-slot="resizable-handle"]').element as HTMLElement;
        handle.focus();
        await frame();
        await nextTick();
        try {
          for (let index = 0; index < 60; index += 1) {
            const started = performance.now();
            handle.dispatchEvent(
              new KeyboardEvent("keydown", {
                bubbles: true,
                cancelable: true,
                key: index % 2 === 0 ? "ArrowRight" : "ArrowLeft",
              }),
            );
            await nextTick();
            handle.getBoundingClientRect();
            samples.push(performance.now() - started);
          }
          expect(container.querySelectorAll('[data-slot="resizable-panel"]')).toHaveLength(2);
          return { panels: 2 };
        } finally {
          wrapper.unmount();
        }
      });
      expect(report.at(-1)?.p95Ms).toBeLessThan(P95_BUDGET_MS);

      await measure("drag", async (samples) => {
        const DragHost = defineComponent({
          setup() {
            return () =>
              h(DragScope, { autoScroll: false }, () => [
                h(
                  Draggable,
                  { data: { id: "performance-card" }, id: "performance-card" },
                  () => "Drag performance card",
                ),
              ]);
          },
        });
        const wrapper = mount(DragHost, { attachTo: container });
        const item = wrapper.get('[data-slot="draggable"]').element as HTMLElement;
        item.focus();
        try {
          item.dispatchEvent(
            new KeyboardEvent("keydown", {
              bubbles: true,
              code: "Space",
              key: " ",
            }),
          );
          await nextTick();
          expect(item.hasAttribute("data-dragging")).toBe(true);
          for (let index = 0; index < SAMPLES; index += 1) {
            const started = performance.now();
            item.dispatchEvent(
              new KeyboardEvent("keydown", {
                bubbles: true,
                cancelable: true,
                code: "ArrowRight",
                key: "ArrowRight",
              }),
            );
            await nextTick();
            item.getBoundingClientRect();
            samples.push(performance.now() - started);
          }
          item.dispatchEvent(
            new KeyboardEvent("keydown", {
              bubbles: true,
              code: "Escape",
              key: "Escape",
            }),
          );
          return { moves: SAMPLES };
        } finally {
          wrapper.unmount();
        }
      });
      expect(report.at(-1)?.p95Ms).toBeLessThan(P95_BUDGET_MS);

      await measure("popover-lifecycle", async (samples) => {
        const OverlayHost = defineComponent({
          setup() {
            const open = ref(false);
            return () =>
              h(
                Popover,
                {
                  modal: false,
                  open: open.value,
                  "onUpdate:open": (value: boolean) => {
                    open.value = value;
                  },
                },
                () => [
                  h(PopoverTrigger, () => "Open"),
                  h(PopoverContent, {}, () => "Overlay content"),
                ],
              );
          },
        });
        for (let index = 0; index < 20; index += 1) {
          const started = performance.now();
          const wrapper = mount(OverlayHost, { attachTo: container });
          await nextTick();
          const trigger = wrapper.get('[data-slot="popover-trigger"]').element as HTMLElement;
          trigger.click();
          await nextTick();
          for (
            let attempt = 0;
            attempt < 10 && !document.querySelector('[data-slot="popover-content"]');
            attempt += 1
          ) {
            await frame();
          }
          await frame();
          expect(document.querySelector('[data-slot="popover-content"]')).not.toBeNull();
          samples.push(performance.now() - started);
          wrapper.unmount();
          await nextTick();
        }
        return { cycles: samples.length };
      });
      expect(report.at(-1)?.p95Ms).toBeLessThan(LIFECYCLE_P95_BUDGET_MS);

      await measure("theme-toggle", async (samples) => {
        const wrapper: VueWrapper = mount(Button, {
          attachTo: container,
          slots: { default: () => "Theme sample" },
        });
        const button = wrapper.get("button").element as HTMLElement;
        const previousTheme = document.documentElement.dataset.theme;
        try {
          for (let index = 0; index < SAMPLES; index += 1) {
            const started = performance.now();
            document.documentElement.dataset.theme = index % 2 === 0 ? "boring" : "space";
            getComputedStyle(button).backgroundColor;
            button.getBoundingClientRect();
            samples.push(performance.now() - started);
          }
          return { themes: 2 };
        } finally {
          if (previousTheme === undefined) delete document.documentElement.dataset.theme;
          else document.documentElement.dataset.theme = previousTheme;
          wrapper.unmount();
        }
      });
      expect(report.at(-1)?.p95Ms).toBeLessThan(P95_BUDGET_MS);

      const heapAfter = await collectHeap();
      await commands.writePerformanceReport(
        "interactions.json",
        `${JSON.stringify(
          {
            schemaVersion: 1,
            measuredAt: new Date().toISOString(),
            kind: "raft-interaction-performance",
            environment: {
              userAgent: navigator.userAgent,
              viewport: {
                width: window.innerWidth,
                height: window.innerHeight,
              },
              hardwareConcurrency: navigator.hardwareConcurrency,
            },
            scenarios: report,
            heap: {
              source: "CDP Runtime.getHeapUsage after HeapProfiler.collectGarbage",
              beforeBytes: heapBefore.usedSize,
              afterBytes: heapAfter.usedSize,
              deltaBytes: heapAfter.usedSize - heapBefore.usedSize,
            },
            budgets: {
              interactionP95Ms: P95_BUDGET_MS,
              lifecycleP95Ms: LIFECYCLE_P95_BUDGET_MS,
            },
          },
          null,
          2,
        )}\n`,
      );
    } finally {
      document.body.replaceChildren();
    }
  }, 60_000);
});
