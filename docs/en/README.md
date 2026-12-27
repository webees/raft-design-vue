# Raft Design Vue — Documentation

**English** | [简体中文](../zh/README.md)

Unofficial Vue 3 port of the [Raft Design System](https://github.com/botiverse/raft-design).
Not affiliated with Botiverse.

## Guides

| Document                                        | Contents                                                         |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| [Getting started](./getting-started.md)         | Install, render, theme, SSR and Tailwind setup                   |
| [Architecture](./architecture.md)               | Monorepo layout, build pipeline, auto-import, tooling            |
| [Upstream sync](./upstream-sync.md)             | Pinned upstream, sync workflow, parity rules, known differences  |
| [Parity baseline](./parity.md)                  | Audit method, re-measurement commands, component groups          |
| [Performance](./performance.md)                 | Real-browser virtualization budgets and dated evidence            |
| [Accessibility](./accessibility.md)             | Automated evidence, scan limits and what is not verified         |
| [Raft CSS analysis](./upstream-css-analysis.md) | What raft.build uses, whether raft-ui is reusable, licensing     |
| [Contributing](../../CONTRIBUTING.md)           | Local setup, porting rules, quality gates, DCO                   |
| [Code of Conduct](../../CODE_OF_CONDUCT.md)     | Community standards and private reporting                        |
| [Security](../../SECURITY.md)                   | Supported versions and reporting                                 |
| [ADR 0001](./adr/0001-upstream-sync.md)         | Why upstream is pinned and only canonical inputs are synced      |
| [ADR 0002](./adr/0002-typescript-declarations.md) | Why declaration output is normalized for strict consumers      |
| [ADR 0003](./adr/0003-bun-rslib-rsbuild.md)     | Why Bun, Rslib, and Rsbuild have separate responsibilities        |
| [ADR 0004](./adr/0004-reka-tailwind-variants.md) | Why Reka UI and Tailwind recipes back the Vue components        |
| [ADR 0005](./adr/0005-browser-static-quality.md) | Why Biome, Vitest, and Chromium evidence are required           |
| [ADR 0006](./adr/0006-changesets-npm-provenance.md) | Why Changesets keeps a narrowly scoped npm publish exception   |
| [ADR 0007](./adr/0007-library-scope.md) | Why the library stays free of app-level frameworks            |
| [ADR 0008](./adr/0008-evidence-bound-audit-state.md) | Why audit review is bound to effective inputs and provenance |

## Project facts

- Vue 3.5, Reka UI, Tailwind CSS v4, Rslib, Bun 1.4.4
- Biome for linting and formatting; no ESLint or Prettier
- Vue APIs are auto-imported in `.vue` files (`src/auto-imports.d.ts`)
- `bun run verify` is the single gate: parity, upstream audit, behavior,
  recipes, docs links, static, lockfile and audit-state checks, Biome, types,
  API surface, props snapshot, tooling tests, unit and browser tests, build,
  tree-shaking, SSR and consumer checks
