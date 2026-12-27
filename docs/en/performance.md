# Performance baselines

**English** | [简体中文](../zh/performance.md)

The performance gate complements functional correctness with measurable
virtualization, rendering and lifecycle costs. It uses a real headless Chromium
browser through Playwright, not jsdom.

## What is measured

`packages/ui/src/components/virtual-list/virtual-list.performance.browser.test.ts`
mounts `VirtualList` with 1,000, 10,000 and 100,000 rows. Each size runs five
independent mounts and thirty programmatic scroll jumps across the full list.
The row viewport is 480 px high with 30 px rows.

`packages/ui/src/test/interactions.performance.browser.test.ts` covers common
interactions: 240 keyboard-driven input updates, 60 keyboard resize steps, 80
keyboard drag steps, 20 Popover open/close lifecycles and 80 theme toggles. It
reports per-scenario p50/p95 latency and event-listener leaks, with p95 ceilings
of 150 ms for interactions and 500 ms for overlay lifecycles.

The report records:

- mount and scroll p50/p95 latency;
- row render calls per scroll jump and peak live DOM row count;
- dropped-frame ratio relative to the median animation-frame interval;
- long-task count and maximum duration where the browser exposes `longtask`;
- JS heap before and after each size, sampled through the Chromium DevTools
  Protocol after an explicit garbage collection; the deltas include warm-up and
  test-runner allocations and are diagnostic, not a leak-only assertion;
- leaked event listeners on `window`, `document` or still-connected elements
  after every unmount.

Element listeners on detached component nodes are not treated as leaks: those
nodes are unreachable once the component is unmounted and are collected with
the DOM subtree.

## Regression budgets

The Chromium test fails when any size exceeds:

- 500 ms mount p95 or 100 ms scroll p95;
- 160 live DOM rows or 160 row-render calls per scroll jump;
- a 0.5 dropped-frame ratio;
- a 500 ms long task;
- any retained global or connected-element listener after unmount.

These ceilings are deliberately wider than the measured baseline because CI
machines vary substantially. The dated JSON report is the measured evidence;
the budgets are the reproducible regression rule.

## Evidence and reproduction

- [2026-12-27 Chromium virtual-list report](../evidence/performance/2026-12-27-chromium/virtual-list.json)
- [2026-12-27 Chromium interaction report](../evidence/performance/2026-12-27-chromium/interactions.json)
- [2026-12-27 build wall-time report](../evidence/performance/2026-12-27-darwin-arm64.json)
- [2026-12-27 three-run repeatability summary](../evidence/performance/2026-12-27-repeatability/summary.json)
- [2026-12-27 docs first-paint report](../evidence/performance/2026-12-27-docs-first-paint.json)

The repeatability run executed the focused benchmark three times on the same
Darwin arm64 host. Across all three runs, the highest interaction p95 was
17.1 ms, the highest virtual-list mount p95 was 19.4 ms, the highest scroll p95
was 2.6 ms, peak live rows stayed at 54, and dropped frames and long tasks
remained at zero. The summary links to all six raw reports so variance can be
audited without relying on a single best sample.

The docs production bundle is also loaded in real Chromium against a local
uncompressed HTTP server. Three runs referenced four entry assets totaling
1,192.3 kB gzip, with FCP and LCP both at a 164 ms p50. The JSON records every
sample, navigation timing, resource transfer and decoded bytes; timing is an
environment-specific observation rather than a portable ceiling.

Run the focused benchmark:

```bash
bun run --cwd packages/ui test:performance
```

Reports are written to `packages/ui/coverage/performance/` by default as
`virtual-list.json` and `interactions.json`, which are ignored local artifacts.
Write dated evidence files from the repository root with:

```bash
PERFORMANCE_REPORT_DIR=docs/evidence/performance/2026-12-27-chromium \
  bun run --cwd packages/ui test:performance
```

`verify` also executes this Chromium benchmark through `test:browser`. Firefox
and WebKit skip the benchmark suite because heap and long-task instruments are
not portable; their functional browser suites still run. Build wall time is
measured separately with `/usr/bin/time -p bun run build` and is not compared
against a fixed machine-independent limit.
