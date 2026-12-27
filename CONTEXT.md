# Quality evolution context

## Current phase

Goal v4 is active at upstream `botiverse/raft-design@828a97be`. R04 was reopened
after an independent audit found that file review state was bound only to the
local SHA and could survive an unrelated upstream commit transition. The new
model binds reviewed evidence to the local hash, relevant upstream scope,
direct/transitive and locked dependencies, rules, and generators.

## Queue head

R04 (`audit-state evidence invalidation`) is in progress. Isolated and real-CLI
coverage now proves upstream, dependency, generator, rules, missing-input, and
task invalidation behavior. Schema 2 migration is complete: the ledger now
records 1,596 files, with 1,494 truthfully pending and 102 directly
reviewed under the input-bound schema. The current batch repairs the core
Button `asChild` path: the caller element becomes the real root while the
loading and content wrappers remain inside it, and non-native controls reuse
the shared keyboard and `aria-disabled` state. The current unit suite passes
220 files / 1,319 tests; the Chromium browser suite passes 45 files / 189
tests; the Button browser file also passes in Chromium, Firefox, and WebKit.
Recent batches preserve Drawer caller attributes and `asChild` accessible
labels across Drawer and Dialog close controls and fix the cross-browser
drawer focus race without weakening the browser assertion, preserve caller
inline styles in the audited `meter` parts, make `TagFilter` caller semantics
override recipe defaults, and remove the remaining PaneGrid pointer and
presence-unmount races. The `filter-menu` audit now fixes Escape layer
handling, phone-sheet active-row semantics, and its open-state ARIA value, with
failing regression tests and Chromium/Firefox/WebKit evidence.
`panel-stack` now collects nested render arrays and fragments like upstream,
with a failing regression test and three-browser coverage. `tab-bar` now
collects nested tab children, renders nested VNode icon arrays as fragments
rather than component types, and uses the element owner window for styles,
timers, and ResizeObserver.
`Tab` now shares that renderer, treats boolean renderables as empty, and keeps
event, timer, and animation-frame construction in the owning window. R01-R03
and R05-R06 remain queued behind the remaining per-file re-review; historical A-H
records cannot close them.

## Blockers

No implementation blocker remains for the R04 code path. A full green gate is
blocked by the truthful migration of the production audit ledger: 1,494 files
need direct re-review before they may be marked reviewed again. Batch or
mechanical signing is forbidden. Actual npm publication remains forbidden for
this cycle.

## Last green gate

There is no current full green gate because the audit ledger truthfully retains
1,494 pending files. The latest scoped evidence is:

- the current candidate records 1,596 files, 102 reviewed, and 1,494 pending.
  `Button` now renders the caller element as its actual root in the `asChild`
  path and keeps the loading/content span inside that root. It reuses shared
  button interaction state for role, keyboard activation, type inference, and
  `aria-disabled`; loading plus disabled still produces the native `disabled`
  state. The core button interaction, Button unit, and Button three-browser
  suites pass, while the full unit suite passes 220 files / 1,319 tests and
  the full Chromium suite passes 45 files / 189 tests. The full `verify`
  command reaches the intentional `check:audit-state` red gate; all remaining
  verification commands pass when run directly.

- the prior Drawer candidate records 1,592 files, 103 reviewed, and 1,489 pending.
  Drawer actions, body, overlay, and close preserve caller `data-slot` and
  other attributes; `DrawerClose` forwards `ariaLabel` through `asChild`
  without forcing a default label, and `DialogClose` retains the same
  accessible-label forwarding. The new shared close-props type removes the
  duplicate that would otherwise fail the zero-clone gate. The five touched
  source/test groups and their exact upstream comparisons are signed in the
  ledger. The Drawer and Dialog browser suites pass in Chromium, Firefox, and
  WebKit (6 tests per engine); the full Chromium suite passes 44 files / 186
  tests, and the complete unit suite passes 220 files / 1,316 tests. The full
  `verify` command stops at the intentional `check:audit-state` red gate; every
  remaining command after that gate passes when run directly, including
  tooling tests, visual parity, build, first-paint measurement, tree-shaking,
  SSR, consumer types, package consumer, and all-workspace typecheck.

- a deterministic WebKit counterexample used a five-second exit transition and
  failed against `9ebc067` because `finalFocus` waited for Presence unmount;
- `DrawerContent` now resolves and applies explicit final focus after the focus
  scope is disabled on close, while retaining the unmount fallback;
- browser tests pass in Chromium, Firefox, and WebKit; unit tests, package
  typecheck, Biome, duplicate detection, and unused-code checks pass;
- the first repair reopened a real WebKit counterexample, kept the assertion
  intact, and moved the ledger from 11 to 13 reviewed files;
- the subsequent full `meter` review found dropped inline styles on
  `MeterLabel` and `MeterValue`, added the failing assertion first, and now
  records 1,579 files, 21 reviewed, and 1,558 pending.
- the previous candidate has 1,580 recorded files, 36 reviewed, and 1,544
  pending. Three new `TagFilter` counterexamples failed before the attribute
  precedence repair and all 29 tag-filter unit tests pass after it.
- the next candidate has 1,582 recorded files, 44 reviewed, and 1,538 pending.
  A PaneGrid hit-margin drag counterexample failed before the repair and now
  passes in Chromium, Firefox, and WebKit; the unsignalled WebKit animation-end
  fallback also reproduces in a unit test and the Drawer browser test now
  passes repeatedly in WebKit.
- the current candidate records 1,583 files, 62 reviewed, and 1,521 pending.
  `filter-menu` now has 17 unit tests and browser tests passing in Chromium,
  Firefox, and WebKit (the touch-only cases remain explicitly skipped outside
  Chromium): Escape closes only a hover-opened value layer, an in-sheet search
  leaves rows unhighlighted until keyboard navigation, and the phone trigger
  reports its real expanded state.
- the next candidate records 1,584 files, 72 reviewed, and 1,512 pending.
  Nested arrays and fragments now survive `PanelStack` page collection, with 15
  unit tests and the 2-test browser suite passing in Chromium, Firefox, and
  WebKit.
- the current candidate records 1,585 files, 85 reviewed, and 1,500 pending.
  `TabBar` now has 28 passing unit tests and its browser suite passes in
  Chromium, Firefox, and WebKit. The overflow icon regression failed before
  recursively rendering VNode arrays, and the foreign-window style regression
  failed before measurement switched to `ownerWindow`.
- the current candidate records 1,588 files, 90 reviewed, and 1,498 pending.
  `Tab` and `TabBar` now share the recursive VNode child normalizer, so boolean
  values become empty rather than invalid component types on both paths.
  `Tab` keyboard and touch menus construct events, animation frames, and
  timers through the element owner window. 47 scoped unit tests and the
  three-browser `TabBar` suite pass.
- the current candidate records 1,588 files, 89 reviewed, and 1,499 pending.
  The `tabs` row-overflow hook no longer carries an unused list ref, and its
  regression test verifies inline-padding reads through a foreign iframe
  window. Four `Tabs` unit suites (16 tests) and the full Chromium, Firefox, and
  WebKit browser suites (4/2/2 tests with the existing touch-only skips) pass.
- the current candidate records 1,589 files, 93 reviewed, and 1,496 pending.
  `SearchShellRoot` and `SearchShellViewport` now merge caller attributes after
  their defaults, preserving caller `data-slot` and `overscroll` overrides.
- the current candidate records 1,590 files, 88 reviewed, and 1,502 pending.
  Tooltip content/arrow callers can override rendered attributes and kebab-case
  body classes; the arrow path now uses the upstream downward geometry.

The following
`742b796` record is historical evidence only and does not certify R04:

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

Continue directly with the R04 production migration and per-file review. Do not
mark a file reviewed without reading its current content and recording a real
reviewer/source. Preserve legacy metadata under `legacyReview` and keep pending
reasons. The next batch should choose the highest-risk pending component
directory, compare it with the locked upstream source, add a failing regression
test before each behavior repair, run affected unit and three-browser suites,
then sign only the exact files actually reviewed. The ledger integrity check is:

```bash
export PATH="$HOME/.bun/bin:/usr/bin:/bin" &&
  cd /Users/x/Desktop/__GITHUB__/webees@raft-design-vue &&
  bun test tooling/quality/audit-state-lib.test.ts \
    tooling/quality/audit-inputs.test.ts \
    tooling/quality/audit-state-io.test.ts \
    tooling/quality/audit-state.integration.test.ts
```

Only after the production ledger has evidence-backed reviewed entries may the
full `bun run verify` and PR #59 Chromium, Firefox, and WebKit checks be used as
candidate acceptance.

Current local evidence:

- `bun test tooling/quality`: 28 passed, 0 failed, 121 expectations.
- `bun run --cwd tooling/quality typecheck`: passed.
- `bun run check:static`: 1,415 files clean.
- `bun run check:docs-links`: 0 broken.
- `bun run check:duplicates`: 0 clones.
- `bun run check:unused`: clean.
- `bun run lint`: clean.
- `bun run typecheck`: all workspaces passed.
- `bun run audit:integrity`: structurally valid, explicitly not review completion.
- `bun run --cwd tooling/quality check`: exits 1 with 1,494 pending.
