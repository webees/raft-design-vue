import { h, nextTick, type Component, type VNodeChild } from "vue";
import { mount } from "@vue/test-utils";
import { commands } from "vitest/browser";
import { describe, expect, it } from "vitest";

import "../../styles.css";
import { isChromium } from "../../test/browser-engine";
import {
  auditEventListeners,
  collectHeap,
  frame,
  median,
  percentile,
} from "../../test/performance-harness";
import VirtualList from "./VirtualList.vue";
import type { VirtualListApi, VirtualListItemRenderProps } from "./virtual-list.types";

declare module "vitest/browser" {
  interface BrowserCommands {
    writePerformanceReport: (name: string, content: string) => Promise<void>;
  }
}

interface Row {
  id: number;
  key: string;
}

const ROWS = [1_000, 10_000, 100_000] as const;
const LIST_HEIGHT = 480;
const ITEM_HEIGHT = 30;
const SCROLL_STEPS = 30;
const MOUNT_SAMPLES = 5;
const DOM_ROW_BUDGET = 160;
const SCROLL_P95_BUDGET_MS = 100;
const MOUNT_P95_BUDGET_MS = 500;

function rowsFor(count: number): Row[] {
  return Array.from({ length: count }, (_, id) => ({ id, key: `row-${id}` }));
}

const List = VirtualList as unknown as Component;

function getKey(row: unknown): string {
  return (row as Row).key;
}

describe.skipIf(!isChromium)("VirtualList performance in Chromium", () => {
  it("keeps 1k/10k/100k rows virtualized with bounded frame and listener costs", async () => {
    const container = document.createElement("div");
    container.setAttribute("data-performance-root", "");
    document.body.append(container);
    const heapBefore = await collectHeap();
    const startedAt = performance.now();
    const report: Array<Record<string, number>> = [];
    let peakDomRows = 0;

    try {
      for (const count of ROWS) {
        const heapBeforeSize = (await collectHeap()).usedSize;
        const result = await (async () => {
          const rows = rowsFor(count);
          const mountSamples: number[] = [];
          let renderCalls = 0;

          const renderRow = (props: unknown): VNodeChild => {
            const { item } = props as VirtualListItemRenderProps<Row>;
            renderCalls += 1;
            return h(
              "div",
              {
                "data-row": item.key,
                style: {
                  boxSizing: "border-box",
                  height: `${ITEM_HEIGHT}px`,
                },
              },
              item.key,
            );
          };

          for (let sample = 0; sample < MOUNT_SAMPLES; sample += 1) {
            const audit = auditEventListeners();
            let wrapper: ReturnType<typeof mount> | undefined;
            let leftovers: string[] = [];
            let rowCount = 0;
            let elapsed = 0;
            try {
              const api = { value: undefined as VirtualListApi | undefined };
              const started = performance.now();
              wrapper = mount(List, {
                attachTo: container,
                props: {
                  componentRef: api,
                  getKey,
                  itemEstimatedSize: ITEM_HEIGHT,
                  itemMinSize: ITEM_HEIGHT,
                  itemResizable: true,
                  items: rows,
                  style: { height: `${LIST_HEIGHT}px`, width: "480px" },
                  children: renderRow,
                },
              });
              await nextTick();
              const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
              for (
                let attempt = 0;
                attempt < 30 && !list.querySelector("[data-row]");
                attempt += 1
              ) {
                await frame();
              }
              await frame();
              elapsed = performance.now() - started;
              rowCount = list.querySelectorAll("[data-row]").length;
              peakDomRows = Math.max(peakDomRows, rowCount);
            } finally {
              wrapper?.unmount();
              await nextTick();
              leftovers = audit.active();
              audit.stop();
              container.replaceChildren();
            }
            mountSamples.push(elapsed);
            expect(leftovers).toEqual([]);
            expect(rowCount).toBeGreaterThan(0);
          }

          const audit = auditEventListeners();
          const api = { value: undefined as VirtualListApi | undefined };
          let wrapper: ReturnType<typeof mount> | undefined;
          let leftovers: string[] = [];
          try {
            wrapper = mount(List, {
              attachTo: container,
              props: {
                componentRef: api,
                getKey,
                itemEstimatedSize: ITEM_HEIGHT,
                itemMinSize: ITEM_HEIGHT,
                itemResizable: true,
                items: rows,
                style: { height: `${LIST_HEIGHT}px`, width: "480px" },
                children: renderRow,
              },
            });
            await nextTick();
            const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
            for (let attempt = 0; attempt < 30 && !list.querySelector("[data-row]"); attempt += 1) {
              await frame();
            }
            await frame();
            expect(api.value).toBeDefined();

            const scrollSamples: number[] = [];
            const frameIntervals: number[] = [];
            renderCalls = 0;
            let rendersDuringScroll = 0;
            let peakForSize = 0;
            let previousFrame = await frame();
            for (let step = 1; step <= SCROLL_STEPS; step += 1) {
              const itemIndex = Math.floor((step * (count - 1)) / SCROLL_STEPS);
              const renderStart = renderCalls;
              const started = performance.now();
              list.scrollTop = itemIndex * ITEM_HEIGHT;
              list.dispatchEvent(new Event("scroll"));
              await nextTick();
              rendersDuringScroll += renderCalls - renderStart;
              list.querySelector("[data-row]")?.getBoundingClientRect();
              scrollSamples.push(performance.now() - started);
              const currentFrame = await frame();
              frameIntervals.push(currentFrame - previousFrame);
              previousFrame = currentFrame;
              peakForSize = Math.max(peakForSize, list.querySelectorAll("[data-row]").length);
            }
            expect(list.querySelectorAll("[data-row]").length).toBeGreaterThan(0);
            expect(peakForSize).toBeLessThanOrEqual(DOM_ROW_BUDGET);
            expect(rendersDuringScroll).toBeGreaterThan(0);
            expect(rendersDuringScroll / SCROLL_STEPS).toBeLessThan(DOM_ROW_BUDGET);
            expect(percentile(scrollSamples, 0.95)).toBeLessThan(SCROLL_P95_BUDGET_MS);
            expect(percentile(mountSamples, 0.95)).toBeLessThan(MOUNT_P95_BUDGET_MS);

            const frameMedian = median(frameIntervals);
            const droppedFrames = frameIntervals.filter(
              (value) => value > frameMedian * 1.75,
            ).length;
            const droppedFrameRatio = droppedFrames / frameIntervals.length;
            expect(droppedFrameRatio).toBeLessThanOrEqual(0.5);
            return {
              rows: count,
              mountP50Ms: Number(median(mountSamples).toFixed(2)),
              mountP95Ms: Number(percentile(mountSamples, 0.95).toFixed(2)),
              scrollP50Ms: Number(median(scrollSamples).toFixed(2)),
              scrollP95Ms: Number(percentile(scrollSamples, 0.95).toFixed(2)),
              rendersPerScroll: Number((rendersDuringScroll / SCROLL_STEPS).toFixed(2)),
              peakDomRows: peakForSize,
              droppedFrameRatio: Number(droppedFrameRatio.toFixed(3)),
            };
          } finally {
            wrapper?.unmount();
            await nextTick();
            rows.length = 0;
            leftovers = audit.active();
            audit.stop();
            container.replaceChildren();
            expect(leftovers).toEqual([]);
          }
        })();
        peakDomRows = Math.max(peakDomRows, result.peakDomRows);
        const heapAfterSize = await collectHeap();
        report.push({
          ...result,
          heapDeltaBytes: heapAfterSize.usedSize - heapBeforeSize,
        });
      }

      const longTaskSupported =
        typeof PerformanceObserver !== "undefined" &&
        PerformanceObserver.supportedEntryTypes.includes("longtask");
      const observedLongTasks = longTaskSupported
        ? performance
            .getEntriesByType("longtask")
            .filter((entry) => entry.startTime >= startedAt)
            .map((entry) => entry.duration)
        : [];
      const longTaskMax = observedLongTasks.length === 0 ? 0 : Math.max(...observedLongTasks);
      expect(longTaskMax).toBeLessThan(500);
      const heapAfter = await collectHeap();
      await commands.writePerformanceReport(
        "virtual-list.json",
        `${JSON.stringify(
          {
            schemaVersion: 1,
            measuredAt: new Date().toISOString(),
            kind: "raft-performance-benchmark",
            environment: {
              userAgent: navigator.userAgent,
              language: navigator.language,
              hardwareConcurrency: navigator.hardwareConcurrency,
              deviceMemory:
                (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null,
              viewport: {
                width: window.innerWidth,
                height: window.innerHeight,
              },
              devicePixelRatio: window.devicePixelRatio,
            },
            metrics: report,
            peakDomRows,
            longTaskSupport: longTaskSupported,
            longTasks: {
              count: observedLongTasks.length,
              maxMs: Number(longTaskMax.toFixed(2)),
            },
            heap: {
              source: "CDP Runtime.getHeapUsage after HeapProfiler.collectGarbage",
              beforeBytes: heapBefore.usedSize,
              totalBeforeBytes: heapBefore.totalSize,
              afterBytes: heapAfter.usedSize,
              totalAfterBytes: heapAfter.totalSize,
              deltaBytes: heapAfter.usedSize - heapBefore.usedSize,
            },
            budgets: {
              mountP95Ms: MOUNT_P95_BUDGET_MS,
              scrollP95Ms: SCROLL_P95_BUDGET_MS,
              domRows: DOM_ROW_BUDGET,
            },
          },
          null,
          2,
        )}\n`,
      );
    } finally {
      container.remove();
    }
  }, 60_000);
});
