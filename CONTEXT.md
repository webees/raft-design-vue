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

The local acceptance surface is green and visual parity runs 38 locked
light/dark screenshots from the standard verify chain. `audit-state.json` now
records the eight A-H operational queues and every audit dimension with scope,
method, evidence, untested areas and reopen conditions (12 covered, 3 partial
with their limits recorded). Queue H contains only the remote
candidate-blocked item: explicit push/PR authorization is required to verify
this exact worktree in GitHub CI and release checks. Manual screen-reader and
real-device behavior remain outside automated coverage and must stay documented
as such.

## Blockers

Remote GitHub acceptance remains blocked on push/PR authorization. The workspace
contains intentional, uncommitted work from earlier rounds and must not be
reset.

## Last green gate

Last complete gate passed on 2026-12-27 with no Node entry in `PATH`:

- upstream `828a97be86d57979b11c7499ac4893d2f4192d21`; parity 118/118, planned
  0; audit 0/118; recipe check no missing tokens; docs 0 broken; audit state
  1,571/1,571 files reviewed after reviewing the first-paint harness, helper
  tests and refreshed build-time evidence.
- all workspace typechecks passed; API 862 root values / 1142 types and 282
  /wip values / 247 types; props 936 up to date; recipe token gate had no
  missing tokens across 118 components; tooling 8 files / 38 Bun-native tests.
- isolated release rehearsal of the current working-tree snapshot:
  `release:version` bumped 0.1.12 -> 0.2.0 and consumed 33 changesets with a
  clean audit state (1538/1538), then the full no-Node `verify` chain passed
  with 219 unit files / 1,295 tests and 44 Chromium browser files / 185 tests.
  Audit state writes now share a Biome-formatting writer with a regression
  test.
- ADR 0007 (English and Chinese) records why the package stays free of
  app-level frameworks (vue-i18n, Pinia, persisted state, Vant, Axios) and
  when Vue 3.5 APIs are adopted; the contributing guides match the
  controlled-wrapper convention and the current 118 component count.
- generated artifacts are idempotent: parity keeps `generatedAt` when the
  component map is unchanged, and repeated generate:props, parity --write,
  build:tokens and build:themes runs left all eight hashes unchanged.
- latest coverage is 94.19 / 85.74 / 92.23 / 95.91 (statements / branches /
  functions / lines), from 16,019/17,007 statements, 9,104/10,618 branches,
  4,144/4,493 functions and 14,161/14,764 lines, with the 90 / 85 / 90 / 90
  floor enforced; the repeated determinism evidence is recorded by Q-020.
- Vitest 219 files / 1,295 tests; Chromium 44 files / 185 tests; visual parity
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
- coverage 94.19% statements, 85.74% branches, 92.23% functions, 95.91% lines;
  thresholds 90/85/90/90; jscpd 0 clones; knip clean.
- tree-shaking passed with production-minified consumers and runtime
  dependencies externalized: TextSans 7.5 kB, Button 8.6 kB, FilterMenu
  28.2 kB, all exports 1,125.3 kB raw / 271.4 kB gzip against a 420 kB ceiling;
  published styles.css 435.1 kB raw / 65.6 kB gzip against an 80 kB ceiling;
  docs 4,652.5 kB raw / 1,608.4 kB gzip; first-paint entry 1,118.5 kB JS /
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

The only remaining acceptance item is external verification of the current
candidate in GitHub CI and the release workflow. When commit and push are
explicitly authorized, first confirm the candidate has not drifted:

```bash
export PATH="$HOME/.bun/bin:/usr/bin:/bin" &&
  cd /Users/x/Desktop/__GITHUB__/webees@raft-design-vue &&
  bun run verify
```

Then run coverage, duplicate/unused checks, the official-registry dependency
audit, three-engine browser tests, package dry-runs and `check:audit-state`.
Remote acceptance remains pending until this uncommitted candidate is
explicitly authorized, pushed and checked by GitHub CI; do not claim remote
completion from local results. PR #59 still points to
`bd9440976c086642cfdad101dc0bc52f0504b566`, whose Chromium and WebKit jobs
failed; both engines pass on the current local candidate.
