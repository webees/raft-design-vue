# Contributing

**English** | [简体中文](./docs/zh/contributing.md)

Thanks for helping build the Vue port of Raft.

## Setup

```bash
bun install
bunx playwright install chromium # add --with-deps on a minimal Linux runner
bun run fetch:upstream # locked upstream source and visual goldens
bun run dev       # docs gallery at http://localhost:3000
bun run verify    # the full gate
```

Participation is governed by the [Code of Conduct](./CODE_OF_CONDUCT.md).
Security and sensitive conduct reports use GitHub's private reporting channel;
see [SECURITY.md](./SECURITY.md).

## Repository map

```
apps/docs          Rsbuild + Vue documentation site
design/            Synced upstream design docs (read-only)
packages/ui        Vue component library and generated tokens
tooling/upstream   Sync, lockfile, drift report, parity manifest
```

## Porting a component

1. After an upstream sync adds a `planned` component to
   `tooling/upstream/component-manifest.json`, pick it. All 118 components in
   the current snapshot are already ported.
2. Read its upstream source and Markdown doc in the pinned snapshot under
   `tooling/upstream/.work/`.
3. Port the recipe first: copy variant names, class strings and data
   attributes. Never rename upstream variants.
4. Implement the Vue SFC with slots instead of React `children`/render props.
   Map Base UI behaviour to Reka UI and document unavoidable API differences.
5. Leave Vue runtime imports out of `.vue` and `.ts` source; the `vue`
   auto-import preset provides them. Public types stay explicitly imported.
6. Add tests for rendering, variants, events, disabled/loading states and
   accessibility attributes.
7. Add a gallery entry in `apps/docs`.
8. Set the manifest status to `ported` and add a Changeset.

## Quality gates

```bash
bun run verify
```

The chain is parity, upstream audit, behavior and recipe checks, docs links,
static, lockfile and audit-state checks, Biome, `vue-tsc`, API surface, props
snapshot, tooling tests, Vitest, Chromium browser tests, production build,
the 38-image visual parity comparison, production build, tree-shaking, the
built-entry SSR smoke test and consumer checks. CI also
enforces duplicate/unused-code checks, coverage and a dependency audit. Pull
requests must be green.

The required browser suite runs in Chromium through Playwright; CI also runs
Firefox and Safari/WebKit as additional evidence. CDP-only pointer and touch
cases are skipped outside Chromium, while layout, focus and keyboard cases run
on every engine. `src/test/accessibility.browser.test.ts` runs axe-core WCAG
A/AA rules over representative components and open overlay surfaces (dialog,
dropdown menu, select listbox, popover), and asserts the 24px pointer target
of compact controls. Automated scans are a regression net only: accessibility
intent follows the upstream design specifications, without a claim of full
WCAG or assistive-technology certification.

Useful subsets:

```bash
bun run lint
bun run typecheck
bun run test
cd packages/ui && bunx vitest run src/components/<name>
bun run --cwd packages/ui test:browser
bun run --cwd packages/ui test:browser:firefox
bun run --cwd packages/ui test:browser:webkit
bun run check:visual
```

## File audit state

`tooling/quality/audit-state.json` binds each reviewed file to its local hash
and to four additional inputs: the relevant upstream scope, direct and
transitive local dependencies plus the locked dependency set, the audit rules,
and source/audit generators. `bun run --cwd tooling/quality update` reconciles
those inputs and reopens affected tasks; it never silently signs off a pending
file.

Review only an exact file that you actually inspected and provide provenance:

```bash
bun run --cwd tooling/quality audit-state.ts \
  --reviewed-by "<identity and review source>" \
  --review path/to/file
```

The CLI rejects wildcards, stale snapshots, missing actors, review-command
strings, and inputs changed before signing. Schema v1 entries are migrated as pending with their original
status retained under `legacyReview`; date-only metadata or a historical
command string is not accepted as proof of review. `integrity` checks structural
integrity only and never substitutes for the full `check` gate.

## Upstream sync

```bash
bun run sync:upstream --ref main
```

This updates `tooling/upstream/upstream.lock.json`, regenerates CSS, refreshes
the docs mirror, rewrites internal links and prints upstream additions. Review
the diff, port anything new, then commit. Never hand-edit synced files;
`bun run check:docs-links` guards the links they point at.

## Commits and releases

- Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
- A Changeset for user-visible changes: `bun run changeset`.
- Sign off every commit (`git commit -s`) for DCO 1.1.
- `main` is protected: no deletion, no force-push, pull request required
  (repository admins keep a bypass for releases).
- Releases are cut from `main` by the release workflow after a green verify.
  Release publication uses Node 22 for npm provenance; local development and
  `bun run verify` remain Bun-only.
- Publishing runs only when `NPM_TOKEN` is configured. Without it, the release
  workflow still prepares the version PR and skips publication with a warning.
- The `changeset-release/main` pull request is version-only; its pull-request
  CI job is skipped, while the push run on `main` verifies the same tree.

## Code style

- Biome is authoritative for both lint and formatting.
- Vue template usage is invisible to Biome's script analysis, so `vue-tsc` is
  the source of truth for `.vue` unused/type-import rules.
- Use `<script setup lang="ts">` with typed props and emits.
- Keep `modelValue` / `update:modelValue` explicit for controlled parity
  wrappers; use `defineModel` only when its local-state semantics match the
  upstream contract.
- Keep components token-driven and free of hard-coded colors.
- Do not hand-edit generated files (`*.generated.ts`, `foundation.css`,
  `themes.css`, `upstream-styles.css`, `tokens.json`, `themes.json`,
  `auto-imports.d.ts`, `apps/docs/src/components.d.ts`, `design/**`).
