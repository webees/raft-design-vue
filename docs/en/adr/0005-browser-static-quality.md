# ADR 0005: Enforce static quality and real-browser evidence

**English** | [简体中文](../../zh/adr/0005-browser-static-quality.md)

- Status: accepted
- Date: 2026-12-24

## Context

jsdom cannot observe layout geometry, pointer capture, focus trapping, real
ResizeObserver behavior, or browser scrolling. A source-only static audit can
also miss unused exports, duplicated implementation blocks, and hydration
mismatches.

## Decision

- **Biome 2.6** (MIT OR Apache-2.0) is the only formatter and linter; ESLint and
  Prettier are not installed. Its configuration is checked in and run on every
  gate.
- **Vitest 5** (MIT) runs unit tests and V8 coverage. **Playwright 1.66**
  (Apache-2.0) with `@vitest/browser-playwright` supplies real-browser tests
  for layout, focus, pointer, keyboard, portal, scroll, and touch behavior.
- CI installs Chromium explicitly, runs the browser suite, enforces coverage
  thresholds of 90% statements, 85% branches, 90% functions and 90% lines,
  `knip`, and the 6-line/40-token `jscpd` gate. Playwright and Vitest are
  development-only and do not enter the package tarball.
- Static package/build checks run before and after build, including the strict
  consumer type compile and a root-import SSR smoke test.

## Consequences

- Chromium remains the required browser engine. CI runs Firefox and
  Safari/WebKit as an additional advisory matrix; CDP-only pointer and touch
  cases are skipped outside Chromium.
- Browser tests are slower than jsdom but provide the evidence needed for
  scroll, drag, focus, and responsive invariants. Unit tests remain the fast
  feedback loop.
- New dependencies are pinned in `bun.lock`, audited in CI, and excluded from
  runtime peer dependencies.
