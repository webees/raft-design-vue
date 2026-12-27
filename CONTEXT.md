# Quality evolution context

## Current phase

Continuous quality hardening after synchronizing upstream
`botiverse/raft-design@828a97be`. The port covers 118/118 component directories,
and release, licensing, Bun-only tooling, modular ESM tree-shaking, SSR,
documentation, cross-browser, RTL and keyboard evidence remain green. The
90/85/90/90 coverage target is now enforced and passes with margin. Automated
accessibility now runs an axe-core WCAG A/AA suite on Chromium, Firefox and
WebKit (representative controls in light and dark mode, dialog, dropdown menu,
select listbox, popover, 24px pointer target) plus token contrast checks in
both color modes. Environment tests now cover RTL logical overflow, a visible
forced-colors focus indicator, 200% zoom with long content and Toast live
regions. Manual screen-reader and real-device coverage is still not verified.

## Queue head

All implementation queues A-H are empty. `audit-state.json` records every audit
dimension with scope, method, evidence, untested areas, reopen conditions and
file hashes (13 covered, 2 partial with explicit environment limits). The two
partial dimensions are accessibility and cross-browser/mobile: automated
Chromium, Firefox, WebKit and axe-core evidence is green, while manual
screen-reader and real-device behavior remain outside this environment.

## Blockers

No implementation blocker remains. Actual npm publication is intentionally
forbidden for this cycle; only isolated versioning and publish dry-runs are in
scope.

## Last green gate

The code candidate `742b796` passed local and remote acceptance on 2026-12-27
with no Node entry in local `PATH`:

- upstream `828a97be86d57979b11c7499ac4893d2f4192d21`; parity 118/118, planned
  0; audit 0/118; recipe check no missing tokens; docs 0 broken; audit state
  1,572/1,572 files reviewed.
- all workspace typechecks passed; API 862 root values / 1142 types and 282
  /wip values / 247 types; props 936 up to date; recipe token gate had no
  missing tokens across 118 components; tooling 8 files / 38 Bun-native tests.
- GitHub PR #59 run `52091040547` passed `verify`, Firefox and WebKit on the
  same code candidate `742b796`.
- isolated release rehearsal from `742b796`:
  `release:version` bumped 0.1.12 -> 0.2.0 and consumed 34 changesets with a
  clean audit state (1538/1538), then the full no-Node `verify` chain passed
  after fetching the pinned upstream snapshot.
- ADR 0007 (English and Chinese) records why the package stays free of
  app-level frameworks (vue-i18n, Pinia, persisted state, Vant, Axios) and
  when Vue 3.5 APIs are adopted; the contributing guides match the
  controlled-wrapper convention and the current 118 component count.
- generated artifacts are idempotent: parity keeps `generatedAt` when the
  component map is unchanged, and repeated generate:props, parity --write,
  build:tokens and build:themes runs left all eight hashes unchanged.
- latest coverage is 94.19 / 85.73 / 92.24 / 95.92 (statements / branches /
  functions / lines), from 16,036/17,025 statements, 9,105/10,620 branches,
  4,149/4,498 functions and 14,177/14,780 lines, with the 90 / 85 / 90 / 90
  floor enforced; the repeated determinism evidence is recorded by Q-020.
- Vitest 219 files / 1,298 tests; Chromium 44 files / 185 tests; visual parity
  19 cases x 2 themes = 38/38 screenshots matched. The complete Firefox and
  WebKit advisory suites each passed 40 files / 154 tests with 4 CDP-only files
  and 31 tests skipped explicitly. SSR consumer and consumer types passed.
- axe-core 4.14.1 (dev dependency only) powers a 7-test accessibility browser
  suite that passed on Chromium, Firefox and WebKit; `token-contrast.test.ts`
  (6 tests) checks 4.5:1 text and 6.8:1 sticker-ink contrast from tokens.json
  in both modes. MenuScroll uses role=group with tabindex=-1 so scrollable
  menus expose only allowed children inside role=menu. Automated evidence and
  untested areas are listed in docs/en/accessibility.md and
  docs/zh/accessibility.md.
- `environment.browser.test.ts` passes in Chromium, Firefox and WebKit for RTL
  logical overflow, 200% zoom with long content and Toast `alert`/`status` live
  regions; its forced-colors keyboard-focus check runs on Chromium.
- `test:performance` passed three consecutive Chromium runs for VirtualList
  (1k/10k/100k rows) and interactions (typing, keyboard resize, keyboard drag,
  Popover lifecycle, theme toggle); all six raw reports and their summary are
  archived under `docs/evidence/performance/2026-12-27-repeatability/`. The
  observed maxima were 17.1 ms interaction p95, 19.4 ms mount p95,
  2.6 ms scroll p95, 54 live rows, zero dropped frames and zero long tasks.
- coverage 94.19% statements, 85.73% branches, 92.24% functions, 95.92% lines;
  thresholds 90/85/90/90; jscpd 0 clones; knip clean.
- tree-shaking passed with production-minified consumers and runtime
  dependencies externalized: TextSans 7.5 kB, Button 8.6 kB, FilterMenu
  28.5 kB, all exports 1,125.7 kB raw / 271.6 kB gzip against a 420 kB ceiling;
  published styles.css 435.1 kB raw / 65.6 kB gzip against an 80 kB ceiling;
  docs 4,652.8 kB raw / 1,608.6 kB gzip; first-paint entry 1,118.7 kB JS /
  73.8 kB CSS gzip. Three Chromium loads measured FCP/LCP p50 at 164 ms and
  stored the environment-specific report at
  `docs/evidence/performance/2026-12-27-docs-first-paint.json`; the measurement
  is now a standard step after the docs build and before tree-shaking. The
  refreshed warm modular-ESM build wall time is 9.92 seconds, recorded in
  `docs/evidence/performance/2026-12-27-darwin-arm64.json`.
- official-registry dependency audit found no high/critical vulnerabilities
  across 427 packages; frozen install unchanged; publish dry-run packed 2,205
  files / 4.65 MB with
  `dist/fonts/OFL.txt`, declarations, and no tests, source maps, or excluded
  brand artwork.

## Next action

No functional task remains. This bookkeeping-only ledger commit must pass the
same local and remote gates; if it does, close the cycle. Any subsequent source
or test change reopens the affected task, review hashes and verification stages.

```bash
export PATH="$HOME/.bun/bin:/usr/bin:/bin" &&
  cd /Users/x/Desktop/__GITHUB__/webees@raft-design-vue &&
  bun run verify
```

Then confirm PR #59's `verify`, Firefox and WebKit jobs for the ledger commit.
